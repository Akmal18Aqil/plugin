# Starter Elementor Addons API

This is the API backend for Starter Elementor Addons, managing license generation (via webhook) and license verification/activation.

## Features

- **License Webhook** (`webhook.js`): Receives paid events from Lynk.id, generates a license key, stores it in Supabase, and emails it to the buyer using Resend.
- **License Verification** (`verify.js`): Activates, deactivates, and verifies license keys for specific domains.

## Tech Stack

- Node.js (Vercel Serverless Functions)
- Supabase
- Resend (Email delivery)
