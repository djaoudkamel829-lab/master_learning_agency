import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../../context/ToastContext';
import ImageUploadField from '../../components/ImageUploadField';

export default function AdminSettingsPage() {
  const { refreshSite } = useSite();
  const { notify } = useToast();
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/api/admin/settings')
      .then((res) => setSettings(res.settings))
      .catch(() => notify('Impossible de charger les paramètres.', 'error'));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/api/admin/settings', settings);
      setSettings(res.settings);
      notify('Paramètres enregistrés et publiés.');
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <div className="p-8 text-sm text-slate-500">Chargement...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">
            Paramètres du site
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Identité de l’agence, logo, devise, coordonnées, réseaux sociaux et mentions légales.
          </p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Enregistrement...' : 'Enregistrer tout'}
        </button>
      </div>

      {/* Identity */}
      <div className="card-surface space-y-5 p-6">
        <h2 className="font-display text-base font-bold text-navy-900">Identité & affichage</h2>
        <ImageUploadField
          label="Logo de l’agence"
          value={settings.logo_url || ''}
          onChange={(url) => setSettings({ ...settings, logo_url: url })}
          hint="Format carré recommandé (PNG ou JPG)."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="label-text">Nom de l’agence</label>
            <input
              type="text"
              value={settings.agency_name || ''}
              onChange={(e) => setSettings({ ...settings, agency_name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Sous-titre</label>
            <input
              type="text"
              value={settings.agency_subtitle || ''}
              onChange={(e) => setSettings({ ...settings, agency_subtitle: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <label className="label-text">Slogan</label>
            <input
              type="text"
              value={settings.tagline || ''}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Devise</label>
            <select
              value={settings.currency || 'DZD'}
              onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
              className="input-field"
            >
              <option value="DZD">DZD (Dinar algérien)</option>
              <option value="EUR">EUR (Euro)</option>
              <option value="USD">USD (Dollar US)</option>
              <option value="MAD">MAD (Dirham marocain)</option>
              <option value="TND">TND (Dinar tunisien)</option>
              <option value="XOF">XOF (Franc CFA)</option>
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-navy-900">
              <input
                type="checkbox"
                checked={Boolean(settings.show_prices)}
                onChange={(e) => setSettings({ ...settings, show_prices: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              Afficher les prix sur le site public
            </label>
          </div>
        </div>
      </div>

      {/* Contact */}
      <div className="card-surface space-y-4 p-6">
        <h2 className="font-display text-base font-bold text-navy-900">Coordonnées</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="label-text">E-mail de contact</label>
            <input
              type="email"
              value={settings.contact_email || ''}
              onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Téléphone</label>
            <input
              type="text"
              value={settings.contact_phone || ''}
              onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
              placeholder="+213 ..."
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">WhatsApp (format international)</label>
            <input
              type="text"
              value={settings.contact_whatsapp || ''}
              onChange={(e) => setSettings({ ...settings, contact_whatsapp: e.target.value })}
              placeholder="+213550000000"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Horaires d’ouverture</label>
            <input
              type="text"
              value={settings.opening_hours || ''}
              onChange={(e) => setSettings({ ...settings, opening_hours: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <label className="label-text">Adresse / Ville</label>
            <input
              type="text"
              value={settings.contact_address || ''}
              onChange={(e) => setSettings({ ...settings, contact_address: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Social */}
      <div className="card-surface space-y-4 p-6">
        <h2 className="font-display text-base font-bold text-navy-900">Réseaux sociaux</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {['facebook', 'instagram', 'linkedin', 'tiktok', 'youtube'].map((net) => (
            <div key={net}>
              <label className="label-text capitalize">{net}</label>
              <input
                type="url"
                value={settings[`social_${net}`] || ''}
                onChange={(e) => setSettings({ ...settings, [`social_${net}`]: e.target.value })}
                placeholder={`https://${net}.com/...`}
                className="input-field"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Footer & Legal */}
      <div className="card-surface space-y-4 p-6">
        <h2 className="font-display text-base font-bold text-navy-900">Pied de page & mentions légales</h2>
        <div>
          <label className="label-text">Présentation courte (pied de page)</label>
          <textarea
            rows={2}
            value={settings.footer_about || ''}
            onChange={(e) => setSettings({ ...settings, footer_about: e.target.value })}
            className="input-field"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="label-text">Entité légale</label>
            <input
              type="text"
              value={settings.legal_entity || ''}
              onChange={(e) => setSettings({ ...settings, legal_entity: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">N° d’immatriculation</label>
            <input
              type="text"
              value={settings.legal_registration || ''}
              onChange={(e) => setSettings({ ...settings, legal_registration: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Responsable de publication</label>
            <input
              type="text"
              value={settings.legal_publisher || ''}
              onChange={(e) => setSettings({ ...settings, legal_publisher: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
        <div>
          <label className="label-text">Texte des mentions légales</label>
          <textarea
            rows={4}
            value={settings.legal_content || ''}
            onChange={(e) => setSettings({ ...settings, legal_content: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">Mention de copyright</label>
          <input
            type="text"
            value={settings.copyright_text || ''}
            onChange={(e) => setSettings({ ...settings, copyright_text: e.target.value })}
            className="input-field"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary !px-7 !py-3">
          <Save className="h-4 w-4" />
          {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
        </button>
      </div>
    </form>
  );
}
