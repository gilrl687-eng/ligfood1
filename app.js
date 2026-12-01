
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


// ============================================
// BLOCO 2 — DADOS E CONFIGURAÇÕES
// ============================================

// LISTA DE RESTAURANTES VINDOS DO SUPABASE
let seed = [];

// RESTAURANTES SALVOS NO APARELHO
let restaurants = JSON.parse(
  localStorage.getItem("lfRestaurants") || "null"
) || [];

// CARRINHO
let cart = JSON.parse(
  localStorage.getItem("lfCart") || "[]"
);

// RESTAURANTE SELECIONADO
let selected = null;

// CONFIGURAÇÕES DO DELIVERY
let settings = JSON.parse(
  localStorage.getItem("lfSettings") ||
  '{"perKm":2,"minimum":5,"distance":3,"promoRestaurant":"","discount":5}'
);

// ENDEREÇO DO CLIENTE
let address = localStorage.getItem("lfAddress") || "";

// PREENCHER ENDEREÇO NA TELA
if ($("delivery_address")) {
  $("delivery_address").value = address;
}

// FORMATAR VALORES EM REAIS
function money(n) {
  return Number(n || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// SALVAR DADOS NO APARELHO
function save() {
  localStorage.setItem("lfCart", JSON.stringify(cart));
  localStorage.setItem("lfRestaurants", JSON.stringify(restaurants));
  localStorage.setItem("lfSettings", JSON.stringify(settings));
}

// CALCULAR DESCONTO DO RESTAURANTE
function promo(id) {
  return String(settings.promoRestaurant) === String(id)
    ? Number(settings.discount) || 0
    : 0;
}

// ============================================
// FIM DO BLOCO 2
// ============================================


// ============================================
// BLOCO 3 — CARREGAR RESTAURANTES E PRODUTOS
// ============================================

async function carregarLigfood() {

  // BUSCAR RESTAURANTES
  const { data: restaurantes, error: erroRestaurantes } =
    await db.from("restaurants").select("*");

  if (erroRestaurantes) {
    console.error("Erro nos restaurantes:", erroRestaurantes.message);
    return null;
  }

  // BUSCAR PRODUTOS
  const { data: produtos, error: erroProdutos } =
    await db.from("products").select("*");

  if (erroProdutos) {
    console.error("Erro nos produtos:", erroProdutos.message);
    return null;
  }

  // ORGANIZAR RESTAURANTES E SEUS PRODUTOS
  seed = (restaurantes || []).map(restaurante => ({

    id: restaurante.id,
    name: restaurante.name,
    desc: restaurante.description || "Restaurante parceiro",
    cat: "Geral",
    emoji: restaurante.emoji || "🍔",
    open: restaurante.open ?? true,

    // PRODUTOS VINCULADOS AO RESTAURANTE
    products: (produtos || [])
      .filter(produto =>
        String(produto.restaurant_id) === String(restaurante.id)
      )
      .map(produto => ({
        id: produto.id,
        name: produto.name,
        desc: produto.description || "Produto disponível",
        price: Number(produto.price)
      }))

  }));

  console.log("LIGFOOD carregado:", seed);

  return seed;
}

// ============================================
// FIM DO BLOCO 3
// ============================================


// ============================================
// BLOCO 4 — MOSTRAR RESTAURANTES NA TELA
// ============================================

function renderRestaurants() {

  if (!$("restaurants")) return;

  const q = $("search") ? $("search").value.toLowerCase() : "";
  const cat = $("category") ? $("category").value : "";

  $("restaurants").innerHTML = restaurants
    .filter(r =>
      (!cat || (r.cat || "Geral") === cat) &&
      (`${r.name || ""} ${r.cat || "Geral"} ${r.desc || ""}`)
        .toLowerCase().includes(q)
    )
    .map(r => `
      <article class="card">

        <div class="emoji">${r.emoji || "🍔"}</div>

        <h3>${r.name || "Restaurante parceiro"}</h3>

        <div class="muted">
          ${r.desc || "Restaurante parceiro"} • ${r.cat || "Geral"}
        </div>

        <p>
          ${r.open ? "🟢 Aberto" : "🔴 Fechado"}
        </p>

        <button onclick="openRestaurant('${r.id}')">
          Ver cardápio
        </button>

      </article>
    `)
    .join("") || "<p>Nenhum restaurante encontrado.</p>";
}

// ATUALIZAR LISTA DE RESTAURANTES
function atualizarRestaurantesLigfood() {

  restaurants = seed;

  localStorage.setItem(
    "lfRestaurants",
    JSON.stringify(restaurants)
  );

  renderRestaurants();
}

// ============================================
// FIM DO BLOCO 4
// ============================================


// ============================================
// BLOCO 5 — ABRIR CARDÁPIO
// ============================================

function openRestaurant(id) {

  selected = id;

  const r = restaurants.find(x => String(x.id) === String(id));

  if (!r) {
    return alert("Restaurante não encontrado.");
  }

  $("menu").classList.remove("hidden");
  $("menuTitle").textContent = r.name;

  $("products").innerHTML = (r.products || [])
    .map(p => `
      <article class="card">
        <div class="row">
          <div>
            <h3>${p.name}</h3>
            <div class="muted">${p.desc}</div>
            <p class="price">${money(p.price)}</p>
          </div>

          <button onclick="add('${p.id}')">
            Adicionar
          </button>
        </div>
      </article>
    `)
    .join("") || "<p>Nenhum produto cadastrado.</p>";

  $("menu").scrollIntoView({ behavior: "smooth" });
}

// ============================================
// FIM DO BLOCO 5
// ============================================


// ============================================
// BLOCO 6 — ADICIONAR PRODUTOS AO CARRINHO
// ============================================

function add(id) {

  const r = restaurants.find(
    x => String(x.id) === String(selected)
  );

  if (!r) return alert("Restaurante não encontrado.");

  const p = (r.products || []).find(
    x => String(x.id) === String(id)
  );

  if (!p) return alert("Produto não encontrado.");

  // NÃO MISTURAR PRODUTOS DE RESTAURANTES DIFERENTES
  if (
    cart.length &&
    String(cart[0].restaurantId) !== String(selected)
  ) {
    if (!confirm(
      "Seu carrinho tem produtos de outro restaurante. Deseja começar outro pedido?"
    )) return;

    cart = [];
  }

  const line = cart.find(
    x => String(x.productId) === String(id)
  );

  if (line) {
    line.qty++;
  } else {
    cart.push({
      restaurantId: selected,
      restaurant: r.name,
      productId: id,
      name: p.name,
      price: p.price,
      qty: 1
    });
  }

  save();
  renderCart();
}

// ============================================
// FIM DO BLOCO 6
// ============================================


// ============================================
// BLOCO 7 — MOSTRAR CARRINHO E VALORES
// ============================================

function renderCart() {

  const sub = cart.reduce(
    (s, x) => s + x.price * x.qty,
    0
  );

  const disc = cart.length
    ? Math.min(promo(cart[0].restaurantId), sub)
    : 0;

  const fee = cart.length
    ? Math.max(settings.minimum, settings.perKm * settings.distance)
    : 0;

  $("cart").innerHTML = cart
    .map((x, i) => `
      <div class="row">
        <span>
          ${x.name} × ${x.qty}
          <br>
          <small>${money(x.price)}</small>
        </span>

        <span>
          <button onclick="qty(${i},-1)">−</button>
          <button onclick="qty(${i},1)">+</button>
        </span>
      </div>
    `)
    .join("") || "<p class='muted'>Seu carrinho está vazio.</p>";

  $("totals").innerHTML = `
    <hr>

    <p class="row">
      <span>Subtotal</span>
      <b>${money(sub)}</b>
    </p>

    <p class="row">
      <span>Desconto</span>
      <b>− ${money(disc)}</b>
    </p>

    <p class="row">
      <span>Entrega (estimativa)</span>
      <b>${money(fee)}</b>
    </p>

    <p class="row">
      <strong>Total</strong>
      <strong>${money(Math.max(0, sub - disc) + fee)}</strong>
    </p>
  `;
}

// ALTERAR QUANTIDADE
function qty(i, n) {

  if (!cart[i]) return;

  cart[i].qty += n;

  if (cart[i].qty <= 0) {
    cart.splice(i, 1);
  }

  save();
  renderCart();
}

// ============================================
// FIM DO BLOCO 7
// ============================================


// ============================================
// BLOCO 8 — ENDEREÇO E NAVEGAÇÃO
// ============================================

$("saveAddress").onclick = () => {

  address = $("delivery_address").value.trim();

  localStorage.setItem("lfAddress", address);

  alert(
    address
      ? "Endereço salvo neste aparelho."
      : "Informe um endereço."
  );
};

$("back").onclick = () => {
  $("menu").classList.add("hidden");
};

$("search").oninput = renderRestaurants;
$("category").onchange = renderRestaurants;

// ============================================
// FIM DO BLOCO 8
// ============================================


// ============================================
// BLOCO 9 — ENVIAR PEDIDO AO SUPABASE
// ============================================

$("checkout").onclick = async () => {

  if (!cart.length) {
    return alert("Adicione produtos ao carrinho.");
  }

  // ATUALIZAR E VALIDAR ENDEREÇO
  address = $("delivery_address").value.trim();

  if (!address) {
    return alert("Informe o endereço de entrega.");
  }

  // CALCULAR VALORES
  const sub = cart.reduce(
    (s, x) => s + x.price * x.qty,
    0
  );

  const disc = Math.min(
    promo(cart[0].restaurantId),
    sub
  );

  const fee = Math.max(
    settings.minimum,
    settings.perKm * settings.distance
  );

  
  // MONTAR PEDIDO
  const order = {
    id: "LF" + Date.now(),
    address: address,
    items: cart,
    subtotal: sub,
    discount: disc,
    deliveryFee: fee,
    total: sub - disc + fee,
    payment: $("payment").value,
    notes: $("notes").value
  };

  // ENVIAR PEDIDO PARA O SUPABASE
  const { error } = await db
    .from("orders")
    .insert([{
      order_number: order.id,  //id do restsurante do carrinho
      customer_name: $("customer_name").value.trim(),// nome do cliente
      customer_phone: $("customer_phone").value.trim(),
      restaurant_id: cart[0].restaurantId,// telefone cliente
      delivery_address: order.address,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      delivery_fee: order.deliveryFee,
      total: order.total,
      payment: order.payment,
      notes: order.notes,
      status: "pending"
    }]);

  // VERIFICAR ERRO
  if (error) {
    console.error("Erro ao salvar pedido:", error);
    return alert("Erro ao salvar pedido: " + error.message);
  }

  // GUARDAR CÓPIA NO APARELHO
  const orders = JSON.parse(
    localStorage.getItem("lfOrders") || "[]"
  );

  orders.unshift(order);

  localStorage.setItem(
    "lfOrders",
    JSON.stringify(orders)
  );

  // LIMPAR CARRINHO
  alert("Pedido enviado com sucesso! Número: " + order.id);

  cart = [];

  save();
  renderCart();
};

// ============================================
// FIM DO BLOCO 9
// ============================================


// ============================================
// BLOCO 10 — CONFIGURAÇÕES DO DELIVERY
// ============================================

function loadSettings() {

  $("perKm").value = settings.perKm;
  $("minimum").value = settings.minimum;
  $("distance").value = settings.distance;
  $("discount").value = settings.discount;

  $("promoRestaurant").innerHTML = restaurants
    .map(r => `
      <option value="${r.id}">${r.name}</option>
    `)
    .join("");

  $("promoRestaurant").value = settings.promoRestaurant;
}

// SALVAR CONFIGURAÇÕES
$("saveSettings").onclick = () => {

  settings = {
    perKm: Number($("perKm").value),
    minimum: Number($("minimum").value),
    distance: Number($("distance").value),
    promoRestaurant: $("promoRestaurant").value,
    discount: Number($("discount").value)
  };

  save();
  renderRestaurants();
  renderCart();

  alert("Configurações salvas.");
};

// ============================================
// FIM DO BLOCO 10
// ============================================


// ============================================
// BLOCO 11 — EXPORTAR PEDIDOS
// ============================================

$("export").onclick = () => {

  const orders = JSON.parse(
    localStorage.getItem("lfOrders") || "[]"
  );

  const blob = new Blob(
    [JSON.stringify(orders, null, 2)],
    { type: "application/json" }
  );

  const a = document.createElement("a");

  a.href = URL.createObjectURL(blob);
  a.download = "ligfood-pedidos.json";
  a.click();

  URL.revokeObjectURL(a.href);
};

// ============================================
// FIM DO BLOCO 11
// ============================================


// ============================================
// BLOCO 12 — IDIOMAS
// ============================================

const translations = {
  pt: "Peça fácil. Receba rápido.",
  en: "Order easily. Get it fast.",
  es: "Pide fácil. Recibe rápido.",
  fr: "Commandez facilement. Recevez rapidement.",
  it: "Ordina facilmente. Ricevi velocemente."
};

$("lang").onchange = () => {
  $("welcome").textContent =
    translations[$("lang").value] || translations.pt;
};

// ============================================
// FIM DO BLOCO 12
// ============================================


// ============================================
// BLOCO 13 — CADASTRO DE CLIENTE
// ============================================

async function cadastrarLigfood() {

  const email = $("email").value.trim();
  const senha = $("senha").value;
  const mensagem = $("login-mensagem");

  try {

    mensagem.textContent = "Iniciando cadastro...";

    if (!email || !senha) {
      mensagem.textContent = "Digite seu e-mail e sua senha.";
      return;
    }

    const { error } = await db.auth.signUp({
      email: email,
      password: senha
    });

    if (error) {
      mensagem.textContent = "Erro Supabase: " + error.message;
      return;
    }

    mensagem.textContent =
      "Cadastro enviado! Confira seu e-mail para confirmar.";

  } catch (erro) {
    mensagem.textContent = "Erro JavaScript: " + erro.message;
  }
}

window.cadastrarLigfood = cadastrarLigfood;

// ============================================
// FIM DO BLOCO 13
// ============================================


// ============================================
// BLOCO 14 — LOGIN
// ============================================

async function entrarLigfood() {

  const email = $("email").value.trim();
  const senha = $("senha").value;
  const mensagem = $("login-mensagem");

  const { error } = await db.auth.signInWithPassword({
    email: email,
    password: senha
  });

  if (error) {
    mensagem.textContent = error.message;
    return;
  }

  mensagem.textContent = "Login realizado com sucesso!";

  // VERIFICAR SE A CONTA É ADMINISTRADORA
  verificarAdminLigfood();
  
}

window.entrarLigfood = entrarLigfood;


// TESTE — VERIFICAR SE LOGIN FOI CARREGADO
console.log("LOGIN LIGFOOD CARREGADO COM SUCESSO");

// ============================================
// FIM DO BLOCO 14
// ============================================


// ============================================
// BLOCO 15 — RECUPERAR SENHA
// ============================================

async function recuperarSenhaLigfood() {

  const email = $("email").value.trim();
  const mensagem = $("login-mensagem");

  if (!email) {
    mensagem.textContent = "Digite seu e-mail primeiro.";
    return;
  }

  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: "https://gilrl687-eng.github.io/ligfood1/"
  });

  mensagem.textContent = error
    ? "Erro: " + error.message
    : "Enviamos um link para seu e-mail!";
}


window.recuperarSenhaLigfood = recuperarSenhaLigfood;

// ============================================
// FIM DO BLOCO 15
// ============================================

// ============================================
// LIGFOOD — BLOCO 15A
// FUNÇÃO: PAINEL MASTER DE PEDIDOS
// ============================================

// COLOQUE AQUI O E-MAIL DA SUA CONTA ADMINISTRADORA
const ADMIN_EMAIL = "gilrl687@gmail.com";

// STATUS E NOMES PARA EXIBIR NO PAINEL
const statusNomes = {
  pending: "Pendente",
  preparing: "Em preparo",
  out_for_delivery: "A caminho",
  delivered: "Entregue",
  cancelled: "Cancelado"
};

// PROTEGER TEXTO INSERIDO NA TELA
function escaparHTML(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[caractere]));
}

// VERIFICAR SE O USUÁRIO É ADMINISTRADOR
async function verificarAdminLigfood() {

  const { data, error } = await db.auth.getUser();

  if (error || !data.user) {
    $("admin-panel").classList.add("hidden");
    return;
  }

  const email = (data.user.email || "").toLowerCase();

  if (email === ADMIN_EMAIL.toLowerCase()) {
    $("admin-panel").classList.remove("hidden");
    carregarPedidosAdmin();
  } else {
    $("admin-panel").classList.add("hidden");
  }
}


// ============================================
// LIGFOOD — SISTEMA DE ALERTA SONORO
// Alarme repetitivo para pedidos novos
// ============================================

let audioContextAdmin = null;
let somAdminAtivado = false;
let intervaloAlarmeAdmin = null;
let pedidosConhecidosAdmin = null;

// EMITIR UM SOM DE ALERTA
function emitirBipAdmin(frequencia) {
  if (!audioContextAdmin) return;

  const oscilador = audioContextAdmin.createOscillator();
  const volume = audioContextAdmin.createGain();

  oscilador.type = "square";
  oscilador.frequency.value = frequencia;

  volume.gain.setValueAtTime(0.18, audioContextAdmin.currentTime);
  volume.gain.exponentialRampToValueAtTime(
    0.001,
    audioContextAdmin.currentTime + 0.25
  );

  oscilador.connect(volume);
  volume.connect(audioContextAdmin.destination);

  oscilador.start();
  oscilador.stop(audioContextAdmin.currentTime + 0.25);
}

// INICIAR ALARME REPETITIVO
function iniciarAlarmeAdmin() {
  if (!somAdminAtivado || intervaloAlarmeAdmin) return;

  let tom = 0;

  intervaloAlarmeAdmin = setInterval(() => {
    emitirBipAdmin(tom % 2 === 0 ? 880 : 1100);
    tom++;
  }, 450);
}

// PARAR ALARME
function pararAlarmeAdmin() {
  if (intervaloAlarmeAdmin) {
    clearInterval(intervaloAlarmeAdmin);
    intervaloAlarmeAdmin = null;
  }
}

// ATIVAR SOM PELO BOTÃO
$("admin-sound").onclick = async function() {
  const AudioContextAdmin =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextAdmin) {
    alert("Seu navegador não suporta o alerta sonoro.");
    return;
  }

  if (!audioContextAdmin) {
    audioContextAdmin = new AudioContextAdmin();
  }

  await audioContextAdmin.resume();

  somAdminAtivado = true;

  emitirBipAdmin(880);

  $("admin-sound").textContent = "🔔 Alerta sonoro ativado";
};

// BOTÃO PARAR ALARME
$("admin-stop-sound").onclick = pararAlarmeAdmin;

// FIM DO SISTEMA DE ALERTA SONORO


// CARREGAR PEDIDOS DO SUPABASE
async function carregarPedidosAdmin() {

  const lista = $("admin-orders");

  lista.innerHTML = "<p>Carregando pedidos...</p>";

  const { data: pedidos, error } = await db
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao carregar pedidos:", error.message);

    lista.innerHTML =
      "<p>Erro ao carregar pedidos: " +
      escaparHTML(error.message) +
      "</p>";

    return;
  }

  const todos = pedidos || [];

  // ATUALIZAR CONTADORES
  $("admin-total").textContent = todos.length;

  $("admin-pending").textContent =
    todos.filter(p => p.status === "pending").length;

  $("admin-preparing").textContent =
    todos.filter(p => p.status === "preparing").length;

  $("admin-delivered").textContent =
    todos.filter(p => p.status === "delivered").length;


// ============================================
// DETECTAR PEDIDOS NOVOS
// Não alerta os pedidos antigos na primeira carga
// ============================================

if (pedidosConhecidosAdmin === null) {
  pedidosConhecidosAdmin = new Set(
    todos.map(p => String(p.id))
  );
} else {
  const pedidosNovos = todos.filter(
    p => !pedidosConhecidosAdmin.has(String(p.id))
  );

  if (pedidosNovos.length > 0) {
    iniciarAlarmeAdmin();
  }

  todos.forEach(p => {
    pedidosConhecidosAdmin.add(String(p.id));
  });
}

// FIM DA DETECÇÃO DE PEDIDOS NOVOS

// ============================================
// LIGFOOD — CONTADORES A CAMINHO E CANCELADOS
// Conta os pedidos conforme o status
// ============================================

$("admin-out-for-delivery").textContent =
  todos.filter(p => p.status === "out_for_delivery").length;

$("admin-cancelled").textContent =
  todos.filter(p => p.status === "cancelled").length;

// FIM DOS NOVOS CONTADORES

  

  // APLICAR FILTRO
  const filtro = $("admin-filter").value;

  const filtrados = filtro === "all"
    ? todos
    : todos.filter(p => p.status === filtro);

  if (!filtrados.length) {
    lista.innerHTML = "<p>Nenhum pedido encontrado.</p>";
    return;
  }

  // MOSTRAR PEDIDOS
  lista.innerHTML = filtrados.map(pedido => {

    const itens = Array.isArray(pedido.items)
      ? pedido.items
      : [];

    const produtosHTML = itens.map(item => `
      <li>
        ${escaparHTML(item.name)}
        × ${Number(item.qty || 1)}
        — ${money(Number(item.price || 0) * Number(item.qty || 1))}
      </li>
    `).join("");

    const statusAtual = statusNomes[pedido.status]
      ? pedido.status
      : "pending";

    return `
      <article class="admin-card">

        <h3>
          Pedido ${escaparHTML(pedido.order_number || pedido.id)}
        </h3>

        <p>
          <strong>Cliente:</strong>
          ${escaparHTML(pedido.customer_name)}
        </p>

        <p>
          <strong>Telefone:</strong>
          ${escaparHTML(pedido.customer_phone)}
        </p>

        <p>
          <strong>Endereço:</strong>
          ${escaparHTML(pedido.delivery_address)}
        </p>

        <p><strong>Produtos:</strong></p>

        <ul>
          ${produtosHTML || "<li>Itens não encontrados</li>"}
        </ul>

        <p>
          <strong>Pagamento:</strong>
          ${escaparHTML(pedido.payment)}
        </p>

        <p>
          <strong>Observações:</strong>
          ${escaparHTML(pedido.notes || "Nenhuma")}
        </p>

        <p>
          <strong>Total:</strong>
          ${money(Number(pedido.total || 0))}
        </p>

        <label>Status do pedido</label>

        <select
          onchange="alterarStatusPedido('${escaparHTML(pedido.id)}', this.value)"
        >
          ${Object.entries(statusNomes).map(([valor, nome]) => `
            <option
              value="${valor}"
              ${statusAtual === valor ? "selected" : ""}
            >
              ${nome}
            </option>
          `).join("")}
        </select>

      </article>
    `;
  }).join("");
}

// ALTERAR STATUS DO PEDIDO
async function alterarStatusPedido(id, novoStatus) {

  if (!statusNomes[novoStatus]) {
    return alert("Status inválido.");
  }

  const confirmar = confirm(
    "Deseja alterar o status para: " +
    statusNomes[novoStatus] +
    "?"
  );

  if (!confirmar) {
    carregarPedidosAdmin();
    return;
  }

  const { error } = await db
    .from("orders")
    .update({ status: novoStatus })
    .eq("id", id);

  if (error) {
    console.error("Erro ao atualizar status:", error.message);

    alert("Não foi possível atualizar o pedido: " + error.message);
    return;
  }

  alert("Status atualizado com sucesso!");

  carregarPedidosAdmin();
}


// ============================================
// LIGFOOD — CONTROLES DO PAINEL MASTER
// ============================================

// BOTÃO ATUALIZAR PEDIDOS MANUALMENTE
$("admin-refresh").onclick = carregarPedidosAdmin;

// FILTRO DE PEDIDOS
$("admin-filter").onchange = carregarPedidosAdmin;

// DISPONIBILIZAR FUNÇÃO PARA OS BOTÕES
window.alterarStatusPedido = alterarStatusPedido;

// ATUALIZAÇÃO AUTOMÁTICA A CADA 10 SEGUNDOS
setInterval(() => {
  const painel = $("admin-panel");

  if (painel && !painel.classList.contains("hidden")) {
    carregarPedidosAdmin();
  }
}, 10000);

// FIM DOS CONTROLES DO PAINEL MASTER



// ============================================
// FIM DO BLOCO 15A
// ============================================

// ============================================
// BLOCO 15B — CRIAR E SALVAR NOVA SENHA
// ============================================

// MOSTRAR OU OCULTAR A SENHA
function alternarVisibilidadeSenha(id, botao) {
  const campo = $(id);

  if (campo.type === "password") {
    campo.type = "text";
    botao.textContent = "Ocultar senha";
  } else {
    campo.type = "password";
    botao.textContent = "Visualizar senha";
  }
}

window.alternarVisibilidadeSenha = alternarVisibilidadeSenha;


// DETECTAR QUANDO O USUÁRIO ABRE O LINK DE RECUPERAÇÃO
db.auth.onAuthStateChange((evento, sessao) => {
  if (evento === "PASSWORD_RECOVERY") {
    $("nova-senha-area").classList.remove("hidden");
    $("login-area").classList.add("hidden");
  }
});


// SALVAR A NOVA SENHA NO SUPABASE
async function salvarNovaSenhaLigfood() {
  const senha = $("nova-senha").value;
  const confirmar = $("confirmar-senha").value;
  const mensagem = $("nova-senha-mensagem");

  if (!senha || !confirmar) {
    mensagem.textContent = "Preencha os dois campos.";
    return;
  }

  if (senha.length < 6) {
    mensagem.textContent = "A senha precisa ter pelo menos 6 caracteres.";
    return;
  }

  if (senha !== confirmar) {
    mensagem.textContent = "As senhas não são iguais.";
    return;
  }

  mensagem.textContent = "Salvando nova senha...";

  const { error } = await db.auth.updateUser({
    password: senha
  });

  if (error) {
    mensagem.textContent = "Erro ao salvar: " + error.message;
    return;
  }

  mensagem.textContent = "Nova senha salva com sucesso!";

  $("nova-senha").value = "";
  $("confirmar-senha").value = "";
}

window.salvarNovaSenhaLigfood = salvarNovaSenhaLigfood;

// ============================================
// FIM DO BLOCO 15B
// ============================================

// ============================================
// BLOCO 15B — CRIAR E SALVAR NOVA SENHA
// ============================================

// MOSTRAR OU OCULTAR A SENHA
function alternarVisibilidadeSenha(id, botao) {
  const campo = $(id);

  if (campo.type === "password") {
    campo.type = "text";
    botao.textContent = "Ocultar senha";
  } else {
    campo.type = "password";
    botao.textContent = "Visualizar senha";
  }
}

window.alternarVisibilidadeSenha = alternarVisibilidadeSenha;


// DETECTAR QUANDO O USUÁRIO ABRE O LINK DE RECUPERAÇÃO
db.auth.onAuthStateChange((evento, sessao) => {
  if (evento === "PASSWORD_RECOVERY") {
    $("nova-senha-area").classList.remove("hidden");
    $("login-area").classList.add("hidden");
  }
});


// SALVAR A NOVA SENHA NO SUPABASE
async function salvarNovaSenhaLigfood() {
  const senha = $("nova-senha").value;
  const confirmar = $("confirmar-senha").value;
  const mensagem = $("nova-senha-mensagem");

  if (!senha || !confirmar) {
    mensagem.textContent = "Preencha os dois campos.";
    return;
  }

  if (senha.length < 6) {
    mensagem.textContent = "A senha precisa ter pelo menos 6 caracteres.";
    return;
  }

  if (senha !== confirmar) {
    mensagem.textContent = "As senhas não são iguais.";
    return;
  }

  mensagem.textContent = "Salvando nova senha...";

  const { error } = await db.auth.updateUser({
    password: senha
  });

  if (error) {
    mensagem.textContent = "Erro ao salvar: " + error.message;
    return;
  }

  mensagem.textContent = "Nova senha salva com sucesso!";

  $("nova-senha").value = "";
  $("confirmar-senha").value = "";
}

window.salvarNovaSenhaLigfood = salvarNovaSenhaLigfood;

// ============================================
// FIM DO BLOCO 15B
// ============================================


// ============================================
// BLOCO 16 — INICIALIZAR APLICATIVO
// ============================================

// CARREGAR RESTAURANTES APENAS UMA VEZ
carregarLigfood()
  .then(dados => {

    if (Array.isArray(dados)) {
      atualizarRestaurantesLigfood();
      loadSettings();
    } else {
      renderRestaurants();
      console.error("Não foi possível carregar os restaurantes.");
    }

    renderCart();
  })
  .catch(erro => {
    console.error("Erro ao iniciar LIGFOOD:", erro);
    renderRestaurants();
    renderCart();
  });


// ============================================
// LIGFOOD — VERIFICAR SESSÃO ADMINISTRATIVA
// FUNÇÃO: MOSTRAR PAINEL SE JÁ ESTIVER LOGADO
// ============================================

verificarAdminLigfood();

// ============================================
// FIM — VERIFICAÇÃO ADMINISTRATIVA
// ============================================
// REGISTRAR SERVICE WORKER
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .catch(erro => console.error("Erro no Service Worker:", erro));
}

console.log("LIGFOOD APP.JS CARREGOU");

// ============================================
// FIM DO BLOCO 16
// ============================================



