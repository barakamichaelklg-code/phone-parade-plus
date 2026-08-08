# PHONEPAY Backend

NestJS backend pour PHONEPAY avec PostgreSQL.

## Structure
- `src/core/` : auth, guards, interceptors, configuration globale.
- `src/modules/` : domaines métiers.
- `src/domain/entities/` : entités PostgreSQL.

## Démarrage
1. `cd backend`
2. `npm install`
3. `npm run start:dev`

## Notes
- Le backend est conçu pour intégrer JWT, refresh tokens, validation, et une architecture modulaire propre.
- Swagger et sécurité HTTP sont prévus dans le bootstrap.
