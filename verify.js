import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export default async function handler(req, res) {
  // CORS preflight request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { license_key, domain, action } = req.body;

  if (!license_key) {
    return res.status(400).json({ status: 'error', message: 'Missing license_key' });
  }

  try {
    // 1. Ambil data lisensi dari Supabase
    const { data: license, error: licenseError } = await supabase
      .from('licenses')
      .select('*')
      .eq('license_key', license_key)
      .maybeSingle();

    if (licenseError || !license) {
      return res.status(200).json({ status: 'invalid', message: 'License key not found' });
    }

    if (license.status !== 'active') {
      return res.status(200).json({ status: 'invalid', message: 'License is suspended' });
    }

    // 2. Jika action adalah 'deactivate'
    if (action === 'deactivate') {
      if (domain) {
        const { error: deleteError } = await supabase
          .from('activations')
          .delete()
          .eq('license_id', license.id)
          .eq('domain', domain);

        if (deleteError) throw deleteError;
        return res.status(200).json({ status: 'deactivated', message: 'License deactivated successfully for this domain' });
      }
      return res.status(400).json({ status: 'error', message: 'Missing domain for deactivation' });
    }

    // 3. Ambil data aktivasi yang sudah ada untuk lisensi ini
    const { data: activations, error: actError } = await supabase
      .from('activations')
      .select('*')
      .eq('license_id', license.id);

    if (actError) throw actError;

    // Periksa apakah domain ini sudah diaktivasi sebelumnya
    const existingActivation = activations.find(act => act.domain === domain);

    if (existingActivation) {
      return res.status(200).json({ status: 'success', message: 'License already active on this domain' });
    }

    // Periksa apakah kuota aktivasi masih mencukupi
    if (activations.length >= license.max_activations) {
      return res.status(200).json({ status: 'limit_reached', message: 'License activation limit reached' });
    }

    // 4. Daftarkan domain baru ke tabel activations
    if (domain) {
      const { error: insertError } = await supabase
        .from('activations')
        .insert([{ license_id: license.id, domain }]);

      if (insertError) throw insertError;
    } else {
      return res.status(400).json({ status: 'error', message: 'Missing domain' });
    }

    return res.status(200).json({ status: 'success', message: 'License activated successfully' });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}
