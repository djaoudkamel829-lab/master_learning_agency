import React from 'react';
import { useSite } from '../context/SiteContext';

export default function LegalPage() {
  const { settings } = useSite();

  return (
    <div className="bg-[#F5F7FA] min-h-[70vh] py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="card-surface p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
            Informations légales
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-navy-900">
            Mentions légales
          </h1>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">Éditeur du site</h2>
              <p className="mt-1">{settings.legal_entity || settings.agency_name}</p>
              {settings.legal_registration && <p className="mt-1">{settings.legal_registration}</p>}
              {settings.legal_publisher && <p className="mt-1">Responsable de publication : {settings.legal_publisher}</p>}
              {settings.contact_address && <p className="mt-1">{settings.contact_address}</p>}
              {settings.contact_email && <p className="mt-1">E-mail : {settings.contact_email}</p>}
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h2 className="font-display text-base font-bold text-navy-900">
                Conditions & protection des données
              </h2>
              <p className="mt-2 whitespace-pre-line">{settings.legal_content}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
