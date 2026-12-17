# Postman — AutoScope API Tests

## Importer dans Postman
1. File → Import → sélectionne les 2 JSON
2. Sélectionne l'environnement **AutoScope Local**
3. Runner → AutoScope API → **Run**

## Importer en CLI (newman)
```bash
npx newman run docs/postman/AutoScope.postman_collection.json \
  -e docs/postman/AutoScope.postman_environment.json --reporters cli

