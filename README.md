# PHONEPAY

**PHONEPAY** est une marketplace professionnelle spécialisée dans la vente de téléphones et accessoires.

## Slogan

Achetez, vendez et discutez en toute sécurité.

## Vision

PHONEPAY propose une application évolutive et modulaire avec un front-end Angular moderne et un back-end NestJS sécurisé, prêt pour une architecture SaaS.

## Fonctionnalités principales

- Authentification complète avec JWT, refresh token, rôle client/vendeur/admin
- Gestion des boutiques et des produits
- Recherche, filtres et tri produits
- Panier, commandes et paiement
- Messagerie en temps réel
- Notifications et tableaux de bord
- Base PostgreSQL prête pour une production
- Documentation et schéma SQL

## Structure du projet

```
phone-parade-plus/
├── backend/                  # Backend NestJS
│   ├── package.json
│   ├── tsconfig.json
│   ├── README.md
│   └── src/
│       ├── app.module.ts
│       ├── main.ts
│       ├── core/
│       │   ├── auth/
│       │   ├── guards/
│       │   └── interceptors/
│       ├── domain/
│       │   └── entities/
│       └── modules/
│           ├── auth/
│           └── users/
├── frontend/                 # Frontend Angular
│   ├── angular.json
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.html
│       ├── main.ts
│       ├── styles.css
│       └── app/
│           ├── app.config.ts
│           ├── app.routes.ts
│           ├── core/
│           │   ├── auth/
│           │   ├── guards/
│           │   └── interceptors/
│           ├── layouts/
│           ├── features/
│           │   ├── auth/
│           │   ├── customer/
│           │   ├── vendor/
│           │   └── admin/
│           └── shared/
├── docs/                     # Architecture et schéma SQL
│   ├── ARCHITECTURE.md
│   └── database/
│       └── phonepay-schema.sql
└── package.json              # Workspace package file (React/Vite existing project)
```

## Démarrage rapide

### Backend

```bash
cd backend
npm install
npm run start:dev
```

### Frontend

```bash
cd frontend
npm install
npm run start
```

## Base technique

- Frontend : Angular, Standalone Components, Signals, Reactive Forms, Tailwind CSS
- Backend : NestJS, TypeORM, PostgreSQL, JWT, Passport, Swagger
- Documentation : diagrammes d'architecture et schéma SQL

## Notes

Ce dépôt contient un squelette complet PHONEPAY. Les routes, services et entités clés sont en place pour permettre une implémentation professionnelle rapide des fonctionnalités marketplace.
