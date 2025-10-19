FROM node:20-alpine

WORKDIR /app

# Copier tous les fichiers d'abord
COPY . .

# Installer les dépendances (quasar prepare va maintenant fonctionner)
RUN npm install

EXPOSE 9000

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]