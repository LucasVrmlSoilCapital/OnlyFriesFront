# Configuration Supabase

Pour utiliser l'authentification Supabase, vous devez créer un fichier `.env` à la racine de votre projet avec les variables suivantes :

```env
REACT_APP_SUPABASE_URL=your_supabase_project_url
REACT_APP_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

## Comment obtenir ces clés :

1. Allez sur [supabase.com](https://supabase.com)
2. Créez un nouveau projet ou utilisez un projet existant
3. Dans le tableau de bord de votre projet, allez dans Settings > API Keys
4. Copiez votre "Project URL" et votre "publishable" key
5. Remplacez les valeurs dans le fichier `.env`

## Fonctionnalités implémentées :

- ✅ Inscription utilisateur
- ✅ Connexion utilisateur
- ✅ Déconnexion
- ✅ Protection des routes
- ✅ Gestion de l'état d'authentification
- ✅ Interface utilisateur responsive 