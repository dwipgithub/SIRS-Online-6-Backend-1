# Backend SIRS 6.3 (Express). Konfigurasi dari .env diberikan saat container
# dijalankan (env_file di docker-compose.yml), tidak ikut ke dalam image.
# Jalankan SATU container saja: draft pratinjau SATUSEHAT RL 4.1/5.1 disimpan
# di memori proses.
# node:20 (bukan slim): punya python/make/g++ untuk bcrypt bila binary jadinya
# tidak bisa diunduh dari GitHub saat build
FROM node:20

ENV NODE_ENV=production \
    TZ=Asia/Jakarta

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

USER node

EXPOSE 5001

CMD ["node", "index.js"]
