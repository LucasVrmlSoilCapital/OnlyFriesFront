# Supabase configuration

To use Supabase authentication, you must create a `.env` file at the root of your project with these variables:

```env
REACT_APP_SUPABASE_URL=your_supabase_project_url
REACT_APP_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

## How to get these keys:

1. Go to [supabase.com](https://supabase.com)
2. Create a new project or use an existing one
3. In your project's dashboard, go to Settings > API Keys
4. Copy your "Project URL" and your "publishable" key
5. Replace the values in the `.env` file

## Implemented features:

- User sign-up
- User sign-in
- Sign-out
- Route protection
- Authentication state management
- Responsive user interface
