import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const resend = new Resend(process.env.RESEND_API_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  try {
    // 1. Dapatkan data pembayaran dari Lynk.id
    const { email, status } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Missing email' });
    }

    if (status && status !== 'PAID' && status !== 'SUCCESS') {
      return res.status(200).json({ message: 'Ignore unpaid status: ' + status });
    }

    // 2. Generate License Key acak (Contoh format: STARTER-XXXX-XXXX-XXXX)
    const randomHex = () => Math.random().toString(16).substr(2, 4).toUpperCase();
    const licenseKey = `STARTER-${randomHex()}-${randomHex()}-${randomHex()}`;

    // 3. Simpan ke database Supabase
    const { data, error } = await supabase
      .from('licenses')
      .insert([{ license_key: licenseKey, buyer_email: email, max_activations: 1 }])
      .select();

    if (error) throw error;

    // 4. Kirim Lisensi ke Email Pembeli via Resend API
    const senderEmail = process.env.SENDER_EMAIL || 'onboarding@resend.dev';
    
    await resend.emails.send({
      from: `Starter Addons <${senderEmail}>`,
      to: email,
      subject: 'Starter Elementor Addons - Kode Lisensi Anda',
      html: `<p>Halo, terima kasih telah membeli Starter Elementor Addons!</p>
             <p>Berikut adalah kode lisensi Anda: <strong>${licenseKey}</strong></p>
             <p>Gunakan kode ini di halaman pengaturan WordPress Anda untuk mengaktifkan seluruh widget.</p>`
    });

    return res.status(200).json({ success: true, message: 'License generated and sent', licenseKey });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
