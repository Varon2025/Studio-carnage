# Déployer Atelier Carnage (100 % gratuit, avec API Gemini & Google Drive)

## Option 1 — Vercel (le plus simple, 100 % gratuit, sans carte bancaire)

1. Synchronisez ce projet sur **GitHub** (dépôt **public ou privé**, les deux sont gratuits sur Vercel).
2. Créez un compte gratuit sur **https://vercel.com** avec votre compte GitHub.
3. Cliquez sur **Add New… → Project**, puis importez votre dépôt GitHub.
4. Avant de cliquer sur **Deploy**, ouvrez **Environment Variables** et ajoutez :
   - **Name** : `GEMINI_API_KEY`
   - **Value** : votre clé API gratuite créée sur **https://aistudio.google.com/apikey**
5. Cliquez sur **Deploy** : Vercel utilise automatiquement `vercel.json` et déploie le site + la route serveur `/api/gemini/ideas` en ~1 minute.
6. **Autoriser Google Drive sur votre URL Vercel** (ex. `atelier-carnage.vercel.app`) :
   - Ajoutez `atelier-carnage.vercel.app` dans Firebase Authentication → Authorized domains :
     `https://console.firebase.google.com/project/gen-lang-client-0741962874/authentication/settings`
   - Et `https://atelier-carnage.vercel.app` dans les *Origines JavaScript autorisées* du client OAuth :
     `https://console.cloud.google.com/apis/credentials?project=gen-lang-client-0741962874`

---

## Option 2 — Votre propre serveur (Linux / VPS / Raspberry Pi / NAS via GitHub)

Prérequis : **Node.js 22+** et **Git**.

```bash
git clone https://github.com/<votre-pseudo>/<votre-depot>.git
cd <votre-depot>
npm install --legacy-peer-deps
npm run build
```

Créez un fichier `.env` à la racine du projet :

```env
GEMINI_API_KEY="VOTRE_CLE_API_GEMINI"
PORT=3000
NODE_ENV=production
```

Puis lancez le serveur :

```bash
NODE_ENV=production npm start
```

Pour qu’il tourne en continu en arrière-plan (ex. avec `pm2`) :

```bash
npm install -g pm2
NODE_ENV=production pm2 start "npm start" --name atelier-carnage
pm2 save
```

*(Pour Google Drive depuis un autre appareil, utilisez HTTPS sur votre nom de domaine et ajoutez ce domaine dans les domaines autorisés ci-dessus.)*
