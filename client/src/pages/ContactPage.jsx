import React, { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, MessageCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useSite } from '../context/SiteContext';
import { useToast } from '../context/ToastContext';

export default function ContactPage() {
  const { settings } = useSite();
  const { notify } = useToast();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/public/messages', form);
      setSent(true);
      notify('Message envoyé avec succès.');
      setForm({ full_name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      notify(err.message || 'Erreur lors de l’envoi.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = settings.contact_whatsapp
    ? `https://wa.me/${settings.contact_whatsapp.replace(/[^0-9]/g, '')}`
    : '';

  return (
    <div className="bg-[#F5F7FA] min-h-[75vh] pb-20">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <p className="text-xs font-bold uppercase tracking-widest text-azure-600">Contact</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            Échangeons sur votre projet
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Une question sur nos formations, un besoin de devis sur mesure ou un projet de collaboration ? Écrivez-nous directement.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="card-surface p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-navy-900">Coordonnées</h2>

              {settings.contact_email && (
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-azure-50 text-azure-600">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">E-mail</p>
                    <a href={`mailto:${settings.contact_email}`} className="text-sm font-medium text-navy-900 hover:text-azure-600">
                      {settings.contact_email}
                    </a>
                  </div>
                </div>
              )}

              {settings.contact_phone && (
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-azure-50 text-azure-600">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Téléphone</p>
                    <a href={`tel:${settings.contact_phone}`} className="text-sm font-medium text-navy-900 hover:text-azure-600">
                      {settings.contact_phone}
                    </a>
                  </div>
                </div>
              )}

              {settings.contact_address && (
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-azure-50 text-azure-600">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Adresse</p>
                    <p className="text-sm text-navy-900">{settings.contact_address}</p>
                  </div>
                </div>
              )}

              {settings.opening_hours && (
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-azure-50 text-azure-600">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Horaires</p>
                    <p className="text-sm text-navy-900">{settings.opening_hours}</p>
                  </div>
                </div>
              )}

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary mt-2 w-full"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  Discuter sur WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="card-surface p-6 sm:p-8">
              {sent ? (
                <div className="py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-navy-900">
                    Merci pour votre message
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Votre message a bien été transmis à notre équipe. Nous vous répondrons dans les meilleurs délais.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="btn-secondary mt-6"
                  >
                    Envoyer un autre message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    Envoyer un message
                  </h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Nom complet *</label>
                      <input
                        type="text"
                        required
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                        className="input-field"
                        placeholder="Votre nom"
                      />
                    </div>
                    <div>
                      <label className="label-text">E-mail *</label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="input-field"
                        placeholder="nom@exemple.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Téléphone</label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="input-field"
                        placeholder="Optionnel"
                      />
                    </div>
                    <div>
                      <label className="label-text">Objet</label>
                      <input
                        type="text"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        className="input-field"
                        placeholder="Ex. Renseignement formation"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label-text">Message *</label>
                    <textarea
                      required
                      rows={5}
                      minLength={10}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="input-field resize-none"
                      placeholder="Décrivez votre besoin..."
                    />
                  </div>

                  <button type="submit" disabled={submitting} className="btn-primary !px-6 !py-3">
                    <Send className="h-4 w-4" />
                    {submitting ? 'Envoi...' : 'Envoyer le message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
