
4
// ============================================
// LIGFOOD — APP.JS
// FUNÇÃO: APLICATIVO DE DELIVERY
// ============================================

// ============================================
// BLOCO 1 — CONFIGURAÇÃO E CONEXÃO SUPABASE
// ============================================

// Mantenha aqui sua URL e sua chave pública atuais.
const SUPABASE_URL = "https://ryszmumxctwqlrhiiqsl.supabase.co";
const SUPABASE_KEY = "sb_publishable_vQjFY_szXjatWQwXMM5t9Q_IkglTXYm";

// FUNÇÃO PARA LOCALIZAR ELEMENTOS DO HTML
const $ = id => document.getElementById(id);

// CONECTAR AO SUPABASE
const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ============================================
// FIM DO BLOCO 1
// ============================================



