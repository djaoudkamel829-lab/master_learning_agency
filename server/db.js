'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('./auth');
const { safeJsonParse } = require('./utils');

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? '/tmp/mla-data' : path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'mla.sqlite');

const DEFAULT_SETTINGS = {
  agency_name: 'MASTER LEARNING AGENCY',
  agency_subtitle: 'Formation & Accompagnement Professionnel',
  tagline: 'Développez vos compétences, structurez vos projets, accélérez votre croissance.',
  logo_url: '/images/logo.png',
  currency: 'DZD',
  show_prices: true,
  contact_email: 'contact@masterlearning.agency',
  contact_phone: '',
  contact_whatsapp: '',
  contact_address: '',
  opening_hours: 'Dimanche – Jeudi, 09h00 – 17h30',
  social_facebook: '',
  social_instagram: '',
  social_linkedin: '',
  social_tiktok: '',
  social_youtube: '',
  footer_about:
    'Agence de formation pratique et d’accompagnement professionnel dédiée aux secteurs de la santé, du numérique, de l’entrepreneuriat et du marketing.',
  copyright_text: 'MASTER LEARNING AGENCY. Tous droits réservés.',
  legal_entity: 'MASTER LEARNING AGENCY',
  legal_registration: '',
  legal_publisher: '',
  legal_content:
    'Toutes les informations présentées sur ce site (programmes, tarifs, horaires, modalités d’inscription) sont gérées par la direction de MASTER LEARNING AGENCY et peuvent être modifiées à tout moment. Les données collectées via les formulaires de demande et l’espace client sont strictement utilisées pour le traitement des demandes et le suivi des prestations.',
};

const DEFAULT_CONTENT = {
  hero_eyebrow: 'Formation · Digital · Entrepreneuriat',
  hero_title: 'Des formations concrètes et un accompagnement pensé pour vos objectifs professionnels.',
  hero_subtitle:
    'MASTER LEARNING AGENCY conçoit et anime des programmes pratiques en santé et sciences, automatisation et développement web, création vidéo, entrepreneuriat et marketing.',
  hero_primary_cta: 'Découvrir nos prestations',
  hero_secondary_cta: 'Demander un accompagnement',
  hero_image: '',
  hero_caption_title: 'Approche orientée terrain',
  hero_caption_text: 'Chaque parcours combine théorie ciblée, mises en pratique et suivi personnalisé.',
  metrics: [
    { value: '4', label: 'Pôles d’expertise complémentaires' },
    { value: '9+', label: 'Programmes et accompagnements actifs' },
    { value: '100%', label: 'Parcours pratiques et encadrés' },
    { value: 'Sur mesure', label: 'Format présentiel, en ligne ou hybride' },
  ],
  poles_eyebrow: 'Nos pôles',
  poles_title: 'Quatre domaines pour répondre aux besoins réels du marché',
  poles_subtitle:
    'Des formations techniques et des prestations d’accompagnement structurées pour les étudiants, les professionnels et les porteurs de projets.',
  featured_eyebrow: 'Catalogue',
  featured_title: 'Nos prestations phares',
  featured_subtitle:
    'Consultez les programmes disponibles, leurs objectifs et demandez directement une inscription ou un devis personnalisé.',
  methodology_eyebrow: 'Méthode',
  methodology_title: 'Un accompagnement clair, de la demande au résultat',
  methodology_subtitle:
    'Chaque dossier fait l’objet d’un suivi structuré depuis votre espace client dédié.',
  methodology_steps: [
    {
      number: '01',
      title: 'Expression du besoin',
      description: 'Sélectionnez la formation ou la prestation souhaitée et envoyez votre demande en quelques instants.',
    },
    {
      number: '02',
      title: 'Échange et cadrage',
      description: 'Notre équipe étudie votre profil, précise le programme, les modalités et vous transmet une proposition claire.',
    },
    {
      number: '03',
      title: 'Formation & pratique',
      description: 'Des sessions concrètes encadrées par des formateurs orientés terrain, avec ateliers et cas d’application.',
    },
    {
      number: '04',
      title: 'Suivi & progression',
      description: 'Retrouvez l’avancement de vos demandes, échanges et documents directement depuis votre espace client.',
    },
  ],
  about_eyebrow: 'À propos',
  about_title: 'Une agence engagée dans la montée en compétences durable',
  about_lead:
    'MASTER LEARNING AGENCY réunit des formations spécialisées et des prestations d’accompagnement adaptées aux exigences actuelles des métiers techniques, digitaux et entrepreneuriaux.',
  about_body:
    'Notre priorité est de proposer des parcours lisibles, directement applicables et encadrés avec rigueur. Que vous souhaitiez acquérir un savoir-faire métier en optique ou en laboratoire, automatiser vos processus, créer votre site web, structurer un projet de startup jusqu’au label ou renforcer votre stratégie marketing, nous vous accompagnons à chaque étape.',
  about_mission:
    'Rendre les compétences pratiques et stratégiques accessibles grâce à des programmes structurés et un suivi de proximité.',
  about_vision:
    'Devenir un partenaire de référence pour les professionnels, les entreprises et les entrepreneurs qui veulent évoluer avec méthode.',
  about_image: '',
  about_values: [
    {
      title: 'Rigueur pédagogique',
      description: 'Des contenus actualisés, organisés en modules progressifs et centrés sur l’application réelle.',
    },
    {
      title: 'Transparence',
      description: 'Des modalités, programmes et devis communiqués clairement dès le premier échange.',
    },
    {
      title: 'Suivi personnalisé',
      description: 'Un accompagnement adapté à votre rythme, votre secteur et vos objectifs professionnels.',
    },
  ],
  testimonials_eyebrow: 'Retours',
  testimonials_title: 'Ce que disent nos apprenants et partenaires',
  cta_eyebrow: 'Passons à l’action',
  cta_title: 'Un projet de formation ou d’accompagnement en tête ?',
  cta_subtitle:
    'Envoyez votre demande dès maintenant ou créez votre compte client pour suivre vos dossiers en toute simplicité.',
  cta_button: 'Faire une demande',
};

const SEED_CATEGORIES = [
  {
    name: 'Santé & Sciences',
    slug: 'sante-sciences',
    description: 'Formations métiers en optique, laboratoire d’analyse, pré-pharmacie et domaine pharmaceutique.',
    sort_order: 1,
  },
  {
    name: 'Digital & Automatisation',
    slug: 'digital-automatisation',
    description: 'Automatisation de workflows N8N, création de sites web et montage vidéo orienté production.',
    sort_order: 2,
  },
  {
    name: 'Startup & Entrepreneuriat',
    slug: 'startup-entrepreneuriat',
    description: 'Parcours complet de l’idéation et du modèle économique jusqu’à la préparation au label startup.',
    sort_order: 3,
  },
  {
    name: 'Accompagnement & Marketing',
    slug: 'accompagnement-marketing',
    description: 'Coaching professionnel sur mesure et accompagnement stratégique dans les formations marketing.',
    sort_order: 4,
  },
];

const SEED_SERVICES = [
  {
    category_slug: 'sante-sciences',
    title: 'Formation en optique',
    slug: 'formation-en-optique',
    short_description:
      'Maîtrisez les fondamentaux de l’optique, le conseil client, la prise de mesures et la gestion pratique d’un espace optique.',
    full_description:
      'Une formation orientée métier conçue pour acquérir des bases solides en optique lunetterie, comprendre les verres et corrections, accompagner chaque client avec rigueur et assurer la gestion quotidienne en point de vente ou en atelier.',
    objectives: [
      'Comprendre les bases de la réfraction et les types de verres correcteurs',
      'Réaliser les prises de mesures et l’ajustement des montures',
      'Maîtriser la lecture d’ordonnance et le conseil personnalisé',
      'Structurer l’accueil client et le suivi en magasin d’optique',
    ],
    target_audience: 'Étudiants, débutants en reconversion et assistants en optique.',
    prerequisites: 'Aucun prérequis technique obligatoire.',
    modules: [
      { title: 'Bases de l’optique et anatomie visuelle', details: 'Vocabulaire métier, défauts visuels et principes de correction.' },
      { title: 'Lecture d’ordonnance et choix des verres', details: 'Matériaux, traitements, géométries et recommandations adaptées.' },
      { title: 'Prises de mesures et atelier', details: 'Écarts pupillaires, hauteurs, centrage et ajustage des montures.' },
      { title: 'Relation client et gestion pratique', details: 'Diagnostic des besoins, présentation des solutions et suivi qualité.' },
    ],
    duration: 'À définir selon la session',
    format: 'Présentiel / Hybride',
    level: 'Tous niveaux',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Inscriptions ouvertes',
    is_featured: 1,
    sort_order: 1,
  },
  {
    category_slug: 'sante-sciences',
    title: 'Laboratoire d’analyse',
    slug: 'laboratoire-danalyse',
    short_description:
      'Formation pratique dédiée aux techniques de base, protocoles d’hygiène, prélèvements et organisation en laboratoire d’analyse.',
    full_description:
      'Ce programme prépare aux réalités du travail en laboratoire d’analyse médicale : respect des règles de biosécurité, circuit des échantillons, préparation des postes, traçabilité et accompagnement de la qualité analytique.',
    objectives: [
      'Appliquer les règles d’hygiène, sécurité et biosécurité en laboratoire',
      'Maîtriser l’organisation du pré-analytique et le circuit des prélèvements',
      'Comprendre le fonctionnement des principaux équipements courants',
      'Assurer la traçabilité et le bon accueil des patients',
    ],
    target_audience: 'Étudiants en biologie/santé, techniciens débutants et candidats à une insertion rapide.',
    prerequisites: 'Notions de base en sciences recommandées.',
    modules: [
      { title: 'Organisation et sécurité au laboratoire', details: 'Normes d’hygiène, équipements de protection et gestion des déchets.' },
      { title: 'Phase pré-analytique', details: 'Identification, réception, étiquetage et conservation des échantillons.' },
      { title: 'Techniques et appareillages courants', details: 'Aperçu pratique des manipulations et contrôles de routine.' },
      { title: 'Qualité, traçabilité et communication', details: 'Gestion administrative des dossiers et relation patient.' },
    ],
    duration: 'À définir selon la session',
    format: 'Présentiel',
    level: 'Débutant à intermédiaire',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Inscriptions ouvertes',
    is_featured: 1,
    sort_order: 2,
  },
  {
    category_slug: 'sante-sciences',
    title: 'Pré-pharmacie et pharmaceutique',
    slug: 'pre-pharmacie-et-pharmaceutique',
    short_description:
      'Acquisition des compétences clés en environnement officinal, gestion des produits pharmaceutiques et conseil de comptoir.',
    full_description:
      'Un parcours structuré pour comprendre le fonctionnement de l’officine et du secteur pharmaceutique : organisation des rayons, gestion des stocks et péremptions, lecture des ordonnances et posture professionnelle auprès des patients.',
    objectives: [
      'Comprendre l’organisation d’une officine et la réglementation de base',
      'Assurer le classement, le suivi des stocks et la rotation des produits',
      'Développer une communication claire et responsable au comptoir',
      'Renforcer sa polyvalence dans le domaine pré-pharmaceutique et pharmaceutique',
    ],
    target_audience: 'Futurs vendeurs en officine, étudiants et personnes en reconversion vers le secteur santé.',
    prerequisites: 'Intérêt pour le domaine de la santé et du service client.',
    modules: [
      { title: 'Cadre de l’officine et métier', details: 'Rôle des intervenants, éthique professionnelle et fonctionnement quotidien.' },
      { title: 'Produits et gestion de stock', details: 'Familles de produits, réception, rangement, dates de péremption et inventaire.' },
      { title: 'Ordonnances et accueil patient', details: 'Lecture méthodique, posture d’écoute et orientation appropriée.' },
      { title: 'Mise en pratique professionnelle', details: 'Cas concrets de comptoir et organisation opérationnelle.' },
    ],
    duration: 'À définir selon la session',
    format: 'Présentiel / Hybride',
    level: 'Tous niveaux',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Inscriptions ouvertes',
    is_featured: 0,
    sort_order: 3,
  },
  {
    category_slug: 'digital-automatisation',
    title: 'Automatisation N8N',
    slug: 'automatisation-n8n',
    short_description:
      'Concevez des workflows fiables avec N8N pour connecter vos outils, automatiser vos tâches répétitives et gagner un temps précieux.',
    full_description:
      'Apprenez à architecturer, déployer et maintenir des scénarios d’automatisation professionnels avec N8N : webhooks, API REST, bases de données, gestion des formulaires, notifications, synchronisation CRM et suivi des erreurs.',
    objectives: [
      'Installer et configurer un environnement N8N propre et sécurisé',
      'Relier formulaires, e-mails, tableurs, CRM et API externes',
      'Construire des scénarios robustes avec conditions et gestion d’erreurs',
      'Livrer des automatisations concrètes prêtes pour une entreprise ou un client',
    ],
    target_audience: 'Entrepreneurs, agences digitales, freelances et équipes opérationnelles.',
    prerequisites: 'Aisance informatique de base ; aucune expérience avancée en code exigée.',
    modules: [
      { title: 'Architecture N8N et premiers workflows', details: 'Interface, déclencheurs, nœuds essentiels et bonnes pratiques.' },
      { title: 'API, Webhooks et formats JSON', details: 'Comprendre les requêtes HTTP, l’authentification et la transformation des données.' },
      { title: 'Scénarios métiers complets', details: 'Capture de prospects, notifications automatisées, reporting et synchronisation.' },
      { title: 'Fiabilité et mise en production', details: 'Gestion des erreurs, journaux d’exécution, sécurité et maintenance.' },
    ],
    duration: 'À définir selon la session',
    format: 'En ligne / Présentiel',
    level: 'Débutant à avancé',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Inscriptions ouvertes',
    is_featured: 1,
    sort_order: 4,
  },
  {
    category_slug: 'digital-automatisation',
    title: 'Création de site web (Web Coding)',
    slug: 'creation-de-site-web-web-coding',
    short_description:
      'Apprenez à concevoir, développer et mettre en ligne des sites web modernes, rapides, responsives et administrables.',
    full_description:
      'Un parcours pratique axé sur la construction réelle de sites vitrines et d’applications web professionnelles : structure propre, design responsive, formulaires dynamiques, espace d’administration, sécurité de base et déploiement.',
    objectives: [
      'Structurer et intégrer une interface web professionnelle et responsive',
      'Développer des fonctionnalités dynamiques et connectées à une base de données',
      'Appliquer les bases indispensables de performance, SEO et sécurité',
      'Mettre son site en ligne et assurer sa maintenance',
    ],
    target_audience: 'Porteurs de projets, étudiants, freelances et professionnels du digital.',
    prerequisites: 'Bonne maîtrise de l’ordinateur et motivation pour la pratique.',
    modules: [
      { title: 'Bases du web et architecture front-end', details: 'HTML, CSS moderne, mise en page responsive et ergonomie.' },
      { title: 'Interactivité et logique applicative', details: 'Composants réutilisables, formulaires, validation et expérience utilisateur.' },
      { title: 'Données et back-office', details: 'Connexion serveur, gestion de contenu dynamique et authentification.' },
      { title: 'Sécurité et mise en ligne', details: 'Contrôle qualité, nom de domaine, hébergement et référencement.' },
    ],
    duration: 'À définir selon la session',
    format: 'En ligne / Présentiel',
    level: 'Débutant à intermédiaire',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Inscriptions ouvertes',
    is_featured: 1,
    sort_order: 5,
  },
  {
    category_slug: 'digital-automatisation',
    title: 'Montage vidéo avec ClodCode',
    slug: 'montage-video-avec-clodcode',
    short_description:
      'Structurez et accélérez votre flux de montage vidéo et de création de contenus grâce aux méthodes pratiques avec ClodCode.',
    full_description:
      'Une formation orientée production pour créer des vidéos rythmées, cohérentes et adaptées aux réseaux sociaux ou à la communication d’entreprise en intégrant les outils et méthodes de montage avec ClodCode.',
    objectives: [
      'Organiser efficacement ses rushs, scripts et séquences de montage',
      'Produire des formats courts et longs avec une qualité visuelle propre',
      'Standardiser ses habillages, sous-titres et exportations',
      'Accélérer la cadence de production tout en gardant un rendu professionnel',
    ],
    target_audience: 'Créateurs de contenu, community managers, agences et indépendants.',
    prerequisites: 'Ordinateur adapté au montage vidéo recommandé.',
    modules: [
      { title: 'Préparation et organisation de projet', details: 'Structure des dossiers, choix des formats et plan de montage.' },
      { title: 'Flux de montage avec ClodCode', details: 'Découpage, assemblage, rythme visuel et enchaînements.' },
      { title: 'Habillage, son et sous-titrage', details: 'Lisibilité, équilibre audio, identité graphique et cohérence.' },
      { title: 'Exportation et déclinaisons', details: 'Paramètres adaptés aux plateformes web et réseaux sociaux.' },
    ],
    duration: 'À définir selon la session',
    format: 'En ligne / Présentiel',
    level: 'Tous niveaux',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Inscriptions ouvertes',
    is_featured: 1,
    sort_order: 6,
  },
  {
    category_slug: 'startup-entrepreneuriat',
    title: 'Formation startup & entrepreneuriat jusqu’au label startup',
    slug: 'formation-startup-et-entrepreneuriat-label-startup',
    short_description:
      'Un parcours complet pour passer de l’idée initiale au dossier solide prêt pour la labellisation startup et le lancement.',
    full_description:
      'De la validation du problème jusqu’à la structuration du dossier de label startup, cette formation vous guide méthodiquement : étude de marché, proposition de valeur, modèle économique, prototype (MVP), pitch deck et préparation aux démarches officielles.',
    objectives: [
      'Identifier une idée pertinente et valider un vrai besoin marché',
      'Construire un modèle économique viable et une feuille de route claire',
      'Préparer un MVP, une présentation (pitch deck) et des prévisions cohérentes',
      'Constituer un dossier rigoureux en vue de l’obtention du label startup',
    ],
    target_audience: 'Porteurs de projets, étudiants entrepreneurs et fondateurs en phase de lancement.',
    prerequisites: 'Avoir une idée de projet ou l’envie de structurer un projet innovant.',
    modules: [
      { title: 'Idéation et validation du problème', details: 'Identification de cible, entretiens exploratoires et différenciation.' },
      { title: 'Business model et stratégie', details: 'Lean Canvas, proposition de valeur, tarification et acquisition.' },
      { title: 'Prototype et mise sur le marché', details: 'Définition du MVP, indicateurs de traction et plan d’exécution.' },
      { title: 'Dossier label startup & pitch', details: 'Critères d’éligibilité, structuration des livrables et entraînement à la présentation.' },
    ],
    duration: 'À définir selon la session',
    format: 'Présentiel / En ligne',
    level: 'Tous niveaux',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Inscriptions ouvertes',
    is_featured: 1,
    sort_order: 7,
  },
  {
    category_slug: 'accompagnement-marketing',
    title: 'Accompagnement professionnel',
    slug: 'accompagnement-professionnel',
    short_description:
      'Suivi individuel ou en équipe pour clarifier vos objectifs, structurer votre évolution métier et renforcer votre efficacité.',
    full_description:
      'Un service d’accompagnement sur mesure destiné aux candidats, salariés, jeunes diplômés et responsables souhaitant franchir un cap professionnel : positionnement, organisation de travail, préparation aux entretiens et plan d’action concret.',
    objectives: [
      'Faire le point sur ses compétences, atouts et axes de progression',
      'Définir un plan d’action professionnel réaliste et mesurable',
      'Améliorer sa posture, sa communication et son organisation',
      'Bénéficier d’un regard extérieur structuré tout au long du parcours',
    ],
    target_audience: 'Professionnels en activité, demandeurs d’emploi, diplômés et managers.',
    prerequisites: 'Aucun.',
    modules: [
      { title: 'Diagnostic initial', details: 'Analyse de la situation actuelle, des objectifs et des contraintes.' },
      { title: 'Feuille de route personnalisée', details: 'Priorisation des étapes clés et définition des indicateurs.' },
      { title: 'Sessions de suivi et mise en œuvre', details: 'Points réguliers, ajustements et outils pratiques.' },
      { title: 'Bilan et consolidation', details: 'Évaluation des résultats et perspectives de continuité.' },
    ],
    duration: 'Sur mesure',
    format: 'En ligne / Présentiel',
    level: 'Sur mesure',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Disponible toute l’année',
    is_featured: 0,
    sort_order: 8,
  },
  {
    category_slug: 'accompagnement-marketing',
    title: 'Accompagnement dans les formations de marketing',
    slug: 'accompagnement-formations-marketing',
    short_description:
      'Un encadrement pratique pour maîtriser les fondamentaux du marketing, structurer vos offres et piloter vos actions d’acquisition.',
    full_description:
      'Nous accompagnons les apprenants, indépendants et équipes dans l’application concrète des concepts marketing : positionnement, ciblage, création d’offres, stratégie de contenu, campagnes digitales et analyse des résultats.',
    objectives: [
      'Clarifier le positionnement et la proposition de valeur d’une offre',
      'Construire un plan de communication et de contenu cohérent',
      'Passer de la théorie marketing à l’exécution terrain',
      'Mesurer les résultats et optimiser ses actions au fil de l’eau',
    ],
    target_audience: 'Étudiants en marketing, entrepreneurs, équipes commerciales et freelances.',
    prerequisites: 'Aucun prérequis spécifique.',
    modules: [
      { title: 'Fondamentaux et positionnement', details: 'Étude de cible, concurrence et différenciation commerciale.' },
      { title: 'Offre et message', details: 'Architecture d’offre, argumentaire clair et parcours client.' },
      { title: 'Canaux et plan d’action', details: 'Stratégie de contenu, visibilité locale/digitale et calendrier éditorial.' },
      { title: 'Pilotage et amélioration', details: 'Suivi des indicateurs clés, retours terrain et optimisation.' },
    ],
    duration: 'Sur mesure',
    format: 'En ligne / Présentiel',
    level: 'Tous niveaux',
    price: null,
    price_mode: 'quote',
    price_label: '',
    next_session: 'Disponible toute l’année',
    is_featured: 0,
    sort_order: 9,
  },
];

const SEED_FAQS = [
  {
    question: 'Comment demander une formation ou une prestation ?',
    answer:
      'Ouvrez la fiche du service qui vous intéresse puis remplissez le formulaire de demande directe. Notre équipe vous recontacte rapidement avec les modalités, le programme détaillé et la proposition tarifaire.',
    sort_order: 1,
  },
  {
    question: 'Les formations sont-elles proposées en présentiel ou en ligne ?',
    answer:
      'Selon le programme, nos sessions se déroulent en présentiel, en ligne ou en format hybride. Le format exact est indiqué sur chaque fiche service et confirmé lors de la prise de contact.',
    sort_order: 2,
  },
  {
    question: 'Puis-je suivre l’avancement de mes demandes ?',
    answer:
      'Oui. En créant un compte client, vous accédez à votre tableau de bord personnel où figurent toutes vos demandes, leur statut en temps réel et les réponses de notre équipe.',
    sort_order: 3,
  },
  {
    question: 'Proposez-vous des tarifs pour les entreprises ou les groupes ?',
    answer:
      'Oui. Pour les équipes, cabinets, pharmacies ou groupes d’étudiants, précisez simplement le nombre de participants dans votre demande afin d’obtenir un devis adapté.',
    sort_order: 4,
  },
];

function createDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'CLIENT' CHECK (role IN ('ADMIN', 'CLIENT')),
      phone TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      must_change_password INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      user_agent TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_used_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      short_description TEXT NOT NULL DEFAULT '',
      full_description TEXT NOT NULL DEFAULT '',
      objectives_json TEXT NOT NULL DEFAULT '[]',
      target_audience TEXT NOT NULL DEFAULT '',
      prerequisites TEXT NOT NULL DEFAULT '',
      modules_json TEXT NOT NULL DEFAULT '[]',
      duration TEXT NOT NULL DEFAULT '',
      format TEXT NOT NULL DEFAULT '',
      level TEXT NOT NULL DEFAULT '',
      price REAL,
      price_mode TEXT NOT NULL DEFAULT 'quote' CHECK (price_mode IN ('quote', 'fixed', 'from')),
      price_label TEXT NOT NULL DEFAULT '',
      next_session TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      cta_label TEXT NOT NULL DEFAULT 'Demander ce service',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_services_category ON services(category_id);
    CREATE INDEX IF NOT EXISTS idx_services_active ON services(is_active);

    CREATE TABLE IF NOT EXISTS service_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      service_id INTEGER,
      service_title TEXT NOT NULL,
      user_id INTEGER,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      preferred_format TEXT NOT NULL DEFAULT '',
      participants INTEGER NOT NULL DEFAULT 1,
      message TEXT NOT NULL DEFAULT '',
      quoted_price REAL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'quoted', 'confirmed', 'completed', 'cancelled')),
      admin_notes TEXT NOT NULL DEFAULT '',
      client_response TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_requests_status ON service_requests(status);
    CREATE INDEX IF NOT EXISTS idx_requests_user ON service_requests(user_id);
    CREATE INDEX IF NOT EXISTS idx_requests_created ON service_requests(created_at);

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      quote TEXT NOT NULL,
      service_label TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL DEFAULT 5,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS page_views (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL,
      service_id INTEGER,
      visitor_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_views_created ON page_views(created_at);
    CREATE INDEX IF NOT EXISTS idx_views_service ON page_views(service_id);

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT NOT NULL DEFAULT '',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL DEFAULT '',
      entity_id TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
  `);

  seedInitialData(db);
  return db;
}

function getKv(db, key, fallback) {
  const row = db.prepare('SELECT value_json FROM kv_store WHERE key = ?').get(key);
  if (!row) return fallback;
  return safeJsonParse(row.value_json, fallback);
}

function setKv(db, key, value) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO kv_store (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(value), now);
}

function seedInitialData(db) {
  const now = new Date().toISOString();

  // Settings & content defaults (only if missing)
  if (!db.prepare('SELECT key FROM kv_store WHERE key = ?').get('settings')) {
    setKv(db, 'settings', DEFAULT_SETTINGS);
  }
  if (!db.prepare('SELECT key FROM kv_store WHERE key = ?').get('content')) {
    setKv(db, 'content', DEFAULT_CONTENT);
  }

  // Initial admin account (only if no admin exists)
  const adminCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN'").get().count;
  if (adminCount === 0) {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@masterlearning.agency').trim().toLowerCase();
    const adminPass = process.env.ADMIN_PASSWORD || 'MLA@2026!Admin';
    const isCustomPass = Boolean(process.env.ADMIN_PASSWORD);

    db.prepare(`
      INSERT INTO users (name, email, password_hash, role, phone, organization, is_active, must_change_password, created_at, updated_at)
      VALUES (?, ?, ?, 'ADMIN', '', 'MASTER LEARNING AGENCY', 1, ?, ?, ?)
    `).run(
      'Administrateur',
      adminEmail,
      hashPassword(adminPass),
      isCustomPass ? 0 : 1,
      now,
      now
    );
  }

  // Seed categories only when table is empty
  const catCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (catCount === 0) {
    const insertCat = db.prepare(`
      INSERT INTO categories (name, slug, description, image_url, sort_order, is_active, created_at, updated_at)
      VALUES (?, ?, ?, '', ?, 1, ?, ?)
    `);
    for (const c of SEED_CATEGORIES) {
      insertCat.run(c.name, c.slug, c.description, c.sort_order, now, now);
    }
  }

  // Seed services only when table is empty
  const svcCount = db.prepare('SELECT COUNT(*) AS count FROM services').get().count;
  if (svcCount === 0) {
    const findCat = db.prepare('SELECT id FROM categories WHERE slug = ?');
    const insertSvc = db.prepare(`
      INSERT INTO services (
        category_id, title, slug, short_description, full_description,
        objectives_json, target_audience, prerequisites, modules_json,
        duration, format, level, price, price_mode, price_label,
        next_session, image_url, cta_label, is_featured, is_active, sort_order,
        views_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'Demander ce service', ?, 1, ?, 0, ?, ?)
    `);
    for (const s of SEED_SERVICES) {
      const cat = findCat.get(s.category_slug);
      insertSvc.run(
        cat ? cat.id : null,
        s.title,
        s.slug,
        s.short_description,
        s.full_description,
        JSON.stringify(s.objectives),
        s.target_audience,
        s.prerequisites,
        JSON.stringify(s.modules),
        s.duration,
        s.format,
        s.level,
        s.price,
        s.price_mode,
        s.price_label,
        s.next_session,
        s.is_featured,
        s.sort_order,
        now,
        now
      );
    }
  }

  // Seed FAQ items only when table is empty
  const faqCount = db.prepare('SELECT COUNT(*) AS count FROM faqs').get().count;
  if (faqCount === 0) {
    const insertFaq = db.prepare(`
      INSERT INTO faqs (question, answer, is_active, sort_order, created_at)
      VALUES (?, ?, 1, ?, ?)
    `);
    for (const f of SEED_FAQS) {
      insertFaq.run(f.question, f.answer, f.sort_order, now);
    }
  }
}

function hydrateService(row) {
  if (!row) return null;
  return {
    id: row.id,
    category_id: row.category_id,
    category_name: row.category_name || '',
    category_slug: row.category_slug || '',
    title: row.title,
    slug: row.slug,
    short_description: row.short_description || '',
    full_description: row.full_description || '',
    objectives: safeJsonParse(row.objectives_json, []),
    target_audience: row.target_audience || '',
    prerequisites: row.prerequisites || '',
    modules: safeJsonParse(row.modules_json, []),
    duration: row.duration || '',
    format: row.format || '',
    level: row.level || '',
    price: row.price === null || row.price === undefined ? null : Number(row.price),
    price_mode: row.price_mode || 'quote',
    price_label: row.price_label || '',
    next_session: row.next_session || '',
    image_url: row.image_url || '',
    cta_label: row.cta_label || 'Demander ce service',
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active),
    sort_order: row.sort_order || 0,
    views_count: row.views_count || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

module.exports = {
  DB_PATH,
  DEFAULT_SETTINGS,
  DEFAULT_CONTENT,
  createDatabase,
  getKv,
  setKv,
  hydrateService,
};
