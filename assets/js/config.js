// Configuração central do site. Única fonte de verdade para contatos e IDs.
export const WHATSAPP_NUMBER = '5588994654939';
export const GA_ID = 'G-HQE2S23LQJ';

// Agente de IA (sev-ai-api no Cloud Run). URL sem barra no final.
// Endpoint consumido: `${AI_PROXY_URL}/v1/chat/${AI_TENANT_ID}` (HEAD para pre-warm, POST para mensagens).
// Enquanto não for uma URL http(s), o widget não faz requisições e responde com o fallback do WhatsApp.
export const AI_PROXY_URL = 'https://sev-ai-api-849577727674.us-central1.run.app';
export const AI_TENANT_ID = 'sevmarket';
