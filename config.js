// Ligação ao Supabase. Preencha com os dados do seu projecto:
// Supabase > Project Settings > API
//   SUPABASE_URL      = "Project URL"
//   SUPABASE_ANON_KEY = chave "anon public"
// A chave anon é pública por desenho; quem protege os dados são as regras do ficheiro 01-esquema.sql.
// NUNCA coloque aqui a chave "service_role".
window.ANGO_CONFIG = {
  SUPABASE_URL: "COLE_AQUI_O_PROJECT_URL",
  SUPABASE_ANON_KEY: "COLE_AQUI_A_CHAVE_ANON",
  // Opcional: contactos mostrados na página "Contactos" do site (deixe vazio para esconder).
  CONTACT_EMAIL: "",
  CONTACT_WHATSAPP: ""   // com indicativo, ex. 244923000000
};
