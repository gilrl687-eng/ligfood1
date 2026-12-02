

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
// LIGFOOD — APP.JS
// BLOCO 2 — DADOS E CONFIGURAÇÕES
// ============================================

// LER DADOS SALVOS COM SEGURANÇA
function lerJSON(chave, padrao) {
  try {
    const valor = localStorage.getItem(chave);
    return valor ? JSON.parse(valor) : padrao;
  } catch (erro) {
    console.error("Erro ao ler armazenamento:", chave, erro);
    return padrao;
  }
}

// RESTAURANTES
let seed = [];
let restaurants = lerJSON("lfRestaurants", []);

// CARRINHO
let cart = lerJSON("lfCart", []);

// RESTAURANTE SELECIONADO
let selected = null;

// CONFIGURAÇÕES DO DELIVERY
let settings = lerJSON("lfSettings", {
  perKm: 2,
  minimum: 5,
  distance: 3,
  promoRestaurant: "",
  discount: 5
});

// ENDEREÇO
let address = localStorage.getItem("lfAddress") || "";

// FORMATAR VALORES EM REAIS
function money(n) {
  return Number(n || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// SALVAR DADOS
function save() {
  localStorage.setItem("lfCart", JSON.stringify(cart));
  localStorage.setItem("lfRestaurants", JSON.stringify(restaurants));
  localStorage.setItem("lfSettings", JSON.stringify(settings));
}

// CALCULAR DESCONTO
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
    throw erroRestaurantes;
  }

  // BUSCAR PRODUTOS
  const { data: produtos, error: erroProdutos } =
    await db.from("products").select("*");

  if (erroProdutos) {
    console.error("Erro nos produtos:", erroProdutos.message);
    throw erroProdutos;
  }

  // ORGANIZAR RESTAURANTES E PRODUTOS
  seed = (restaurantes || []).map(restaurante => ({

    id: restaurante.id,
    name: restaurante.name,
    desc: restaurante.description || "Restaurante parceiro",
    cat: restaurante.category || "Geral",
    emoji: restaurante.emoji || "🍔",
    open: restaurante.open ?? true,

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
// BLOCO 4 — MOSTRAR RESTAURANTES
// ============================================

function renderRestaurants() {

  if (!$("restaurants")) return;

  const q = $("search")
    ? $("search").value.toLowerCase()
    : "";

  const cat = $("category")
    ? $("category").value
    : "";

  $("restaurants").innerHTML = restaurants
    .filter(r =>
      (!cat || (r.cat || "Geral") === cat) &&
      (`${r.name || ""} ${r.cat || "Geral"} ${r.desc || ""}`)
        .toLowerCase().includes(q)
    )
    .map(r => `
      <article class="card">

        <div class="emoji">${escaparHTML(r.emoji || "🍔")}</div>

        <h3>${escaparHTML(r.name || "Restaurante parceiro")}</h3>

        <div class="muted">
          ${escaparHTML(r.desc || "Restaurante parceiro")}
          • ${escaparHTML(r.cat || "Geral")}
        </div>

        <p>${r.open ? "🟢 Aberto" : "🔴 Fechado"}</p>

        <button onclick="openRestaurant('${escaparHTML(r.id)}')">
          Ver cardápio
        </button>

      </article>
    `)
    .join("") || "<p>Nenhum restaurante encontrado.</p>";
}

// ATUALIZAR RESTAURANTES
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

  const r = restaurants.find(
    x => String(x.id) === String(id)
  );

  if (!r) {
    return alert("Restaurante não encontrado.");
  }

  if (!$("menu") || !$("menuTitle") || !$("products")) return;

  $("menu").classList.remove("hidden");
  $("menuTitle").textContent = r.name;

  $("products").innerHTML = (r.products || [])
    .map(p => `
      <article class="card">

        <div class="row">
          <div>
            <h3>${escaparHTML(p.name)}</h3>
            <div class="muted">${escaparHTML(p.desc)}</div>
            <p class="price">${money(p.price)}</p>
          </div>

          <button onclick="add('${escaparHTML(p.id)}')">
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

  // NÃO MISTURAR RESTAURANTES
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
// BLOCO 7 — CARRINHO E VALORES
// ============================================

function renderCart() {

  if (!$("cart") || !$("totals")) return;

  const sub = cart.reduce(
    (s, x) => s + Number(x.price) * Number(x.qty),
    0
  );

  const disc = cart.length
    ? Math.min(promo(cart[0].restaurantId), sub)
    : 0;

  const fee = cart.length
    ? Math.max(
        Number(settings.minimum),
        Number(settings.perKm) * Number(settings.distance)
      )
    : 0;

  $("cart").innerHTML = cart
    .map((x, i) => `
      <div class="row">

        <span>
          ${escaparHTML(x.name)} × ${Number(x.qty)}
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

if ($("delivery_address")) {
  $("delivery_address").value = address;
}

// SALVAR ENDEREÇO
if ($("saveAddress")) {
  $("saveAddress").onclick = () => {

    address = $("delivery_address").value.trim();

    if (!address) {
      return alert("Informe um endereço.");
    }

    localStorage.setItem("lfAddress", address);

    alert("Endereço salvo neste aparelho.");
  };
}

// VOLTAR DO CARDÁPIO
if ($("back")) {
  $("back").onclick = () => {
    $("menu").classList.add("hidden");
  };
}

// PESQUISA
if ($("search")) {
  $("search").oninput = renderRestaurants;
}

// CATEGORIAS
if ($("category")) {
  $("category").onchange = renderRestaurants;
}

// ============================================
// FIM DO BLOCO 8
// ============================================


// ============================================
// BLOCO 9 — ENVIAR PEDIDOS AO SUPABASE
// ============================================

if ($("checkout")) {

  $("checkout").onclick = async () => {

    if (!cart.length) {
      return alert("Adicione produtos ao carrinho.");
    }

    address = $("delivery_address")
      ? $("delivery_address").value.trim()
      : "";

    if (!address) {
      return alert("Informe o endereço de entrega.");
    }

    const nome = $("customer_name")
      ? $("customer_name").value.trim()
      : "";

    const telefone = $("customer_phone")
      ? $("customer_phone").value.trim()
      : "";

    if (!nome || !telefone) {
      return alert("Informe seu nome e telefone.");
    }

    // CALCULAR VALORES
    const sub = cart.reduce(
      (s, x) => s + Number(x.price) * Number(x.qty),
      0
    );

    const disc = Math.min(
      promo(cart[0].restaurantId),
      sub
    );

    const fee = Math.max(
      Number(settings.minimum),
      Number(settings.perKm) * Number(settings.distance)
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
      payment: $("payment") ? $("payment").value : "",
      notes: $("notes") ? $("notes").value.trim() : ""
    };

    // EVITAR CLIQUES DUPLICADOS
    const botao = $("checkout");
    botao.disabled = true;

    try {
// ENVIAR PEDIDO PARA O SUPABASE
const { error } = await db
  .from("orders")
  .insert([{
    order_number: order.id,
    customer_name: nome,
    customer_phone: telefone,
    restaurant_id: cart[0].restaurantId,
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

if (error) {
  console.error("Erro ao salvar pedido:", error);
  alert("Erro ao salvar pedido: " + error.message);
  return;
      }


      // GUARDAR CÓPIA LOCAL
      const orders = lerJSON("lfOrders", []);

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

    } catch (erro) {

      console.error("Erro inesperado no pedido:", erro);
      alert("Erro inesperado: " + erro.message);

    } finally {
      botao.disabled = false;
    }
  };
}



// ============================================
// BLOCO 9 — ENVIAR PEDIDOS AO SUPABASE
// ============================================

if ($("checkout")) {

  $("checkout").onclick = async () => {

    if (!cart.length) {
      return alert("Adicione produtos ao carrinho.");
    }

    address = $("delivery_address")
      ? $("delivery_address").value.trim()
      : "";

    if (!address) {
      return alert("Informe o endereço de entrega.");
    }

    const nome = $("customer_name")
      ? $("customer_name").value.trim()
      : "";

    const telefone = $("customer_phone")
      ? $("customer_phone").value.trim()
      : "";

    if (!nome || !telefone) {
      return alert("Informe seu nome e telefone.");
    }

    // VERIFICAR LOGIN DO CLIENTE
    const { data: authData, error: authError } =
      await db.auth.getUser();

    if (authError || !authData.user) {
      return alert(
        "Entre na sua conta antes de finalizar o pedido."
      );
    }

    const usuario = authData.user;

    // CALCULAR VALORES
    const sub = cart.reduce(
      (s, x) => s + Number(x.price) * Number(x.qty),
      0
    );

    const disc = Math.min(
      promo(cart[0].restaurantId),
      sub
    );

    const fee = Math.max(
      Number(settings.minimum),
      Number(settings.perKm) * Number(settings.distance)
    );

    // EVITAR CLIQUES DUPLICADOS
    const botao = $("checkout");
    botao.disabled = true;

    try {

      // SALVAR NOME E TELEFONE NO PERFIL
      const { data: perfil, error: perfilError } =
        await db
          .from("profiles")
          .update({
            name: nome,
            phone: telefone
          })
          .eq("id", usuario.id)
          .select("id")
          .maybeSingle();

      if (perfilError) {
        throw new Error(
          "Erro ao salvar perfil: " + perfilError.message
        );
      }

      if (!perfil) {
        throw new Error(
          "Perfil do cliente não encontrado."
        );
      }

      // MONTAR PEDIDO
      const order = {
        id: "LF" + Date.now(),
        address: address,
        items: cart,
        subtotal: sub,
        discount: disc,
        deliveryFee: fee,
        total: sub - disc + fee,
        payment: $("payment")
          ? $("payment").value
          : "",
        notes: $("notes")
          ? $("notes").value.trim()
          : ""
      };

      // ENVIAR PEDIDO COM ID REAL DO CLIENTE
      const { error } = await db
        .from("orders")
        .insert([{
          order_number: order.id,
          customer_id: usuario.id,
          customer_name: nome,
          customer_phone: telefone,
          restaurant_id: cart[0].restaurantId,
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

      if (error) {
        throw new Error(
          "Erro ao salvar pedido: " + error.message
        );
      }

      // GUARDAR CÓPIA LOCAL
      const orders = lerJSON("lfOrders", []);

      orders.unshift(order);

      localStorage.setItem(
        "lfOrders",
        JSON.stringify(orders)
      );

      // LIMPAR CARRINHO
      alert(
        "Pedido enviado com sucesso! Número: " + order.id
      );

      cart = [];

      save();
      renderCart();

    } catch (erro) {

      console.error("Erro no pedido:", erro);

      alert(erro.message);

    } finally {

      botao.disabled = false;
    }
  };
}




// ============================================
// BLOCO 10 — CONFIGURAÇÕES DO DELIVERY
// ============================================

function loadSettings() {

  if ($("perKm")) $("perKm").value = settings.perKm;
  if ($("minimum")) $("minimum").value = settings.minimum;
  if ($("distance")) $("distance").value = settings.distance;
  if ($("discount")) $("discount").value = settings.discount;

  if ($("promoRestaurant")) {

    $("promoRestaurant").innerHTML = restaurants
      .map(r => `
        <option value="${escaparHTML(r.id)}">
          ${escaparHTML(r.name)}
        </option>
      `)
      .join("");

    $("promoRestaurant").value = settings.promoRestaurant;
  }
}

// SALVAR CONFIGURAÇÕES
if ($("saveSettings")) {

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
}

// ============================================
// FIM DO BLOCO 10
// ============================================


// ============================================
// BLOCO 11 — EXPORTAR PEDIDOS
// ============================================

if ($("export")) {

  $("export").onclick = () => {

    const orders = lerJSON("lfOrders", []);

    const blob = new Blob(
      [JSON.stringify(orders, null, 2)],
      { type: "application/json" }
    );

    const a = document.createElement("a");

    const url = URL.createObjectURL(blob);

    a.href = url;
    a.download = "ligfood-pedidos.json";
    a.click();

    URL.revokeObjectURL(url);
  };
}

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

if ($("lang")) {

  $("lang").onchange = () => {

    if ($("welcome")) {
      $("welcome").textContent =
        translations[$("lang").value] || translations.pt;
    }
  };
}

// ============================================
// FIM DO BLOCO 12
// ============================================


// ============================================
// BLOCO 13 — CADASTRO DE CLIENTE
// ============================================

async function cadastrarLigfood() {

  const email = $("email") ? $("email").value.trim() : "";
  const senha = $("senha") ? $("senha").value : "";
  const mensagem = $("login-mensagem");

  if (!mensagem) return;

  try {

    mensagem.textContent = "Iniciando cadastro...";

    if (!email || !senha) {
      mensagem.textContent = "Digite seu e-mail e sua senha.";
      return;
    }

    if (senha.length < 6) {
      mensagem.textContent = "A senha precisa ter pelo menos 6 caracteres.";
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

  const email = $("email") ? $("email").value.trim() : "";
  const senha = $("senha") ? $("senha").value : "";
  const mensagem = $("login-mensagem");

  if (!mensagem) return;

  if (!email || !senha) {
    mensagem.textContent = "Digite seu e-mail e sua senha.";
    return;
  }

  try {

    const { error } = await db.auth.signInWithPassword({
      email: email,
      password: senha
    });

    if (error) {
      mensagem.textContent = error.message;
      return;
    }

    mensagem.textContent = "Login realizado com sucesso!";

    await verificarAdminLigfood();

  } catch (erro) {

    mensagem.textContent = "Erro no login: " + erro.message;

  }
}

window.entrarLigfood = entrarLigfood;

// ============================================
// FIM DO BLOCO 14
// ============================================


// ============================================
// BLOCO 15 — RECUPERAR SENHA
// ============================================

async function recuperarSenhaLigfood() {

  const email = $("email") ? $("email").value.trim() : "";
  const mensagem = $("login-mensagem");

  if (!mensagem) return;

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
// BLOCO 15A — PAINEL MASTER
// ============================================

// E-MAIL DO ADMINISTRADOR
const ADMIN_EMAIL = "gilrl687@gmail.com";

// NOMES DOS STATUS
const statusNomes = {
  pending: "Pendente",
  preparing: "Em preparo",
  out_for_delivery: "A caminho",
  delivered: "Entregue",
  cancelled: "Cancelado"
};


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
// LIGFOOD — APP.JS
// BLOCO 2 — DADOS E CONFIGURAÇÕES
// ============================================

// LER DADOS SALVOS COM SEGURANÇA
function lerJSON(chave, padrao) {
  try {
    const valor = localStorage.getItem(chave);
    return valor ? JSON.parse(valor) : padrao;
  } catch (erro) {
    console.error("Erro ao ler armazenamento:", chave, erro);
    return padrao;
  }
}

// RESTAURANTES
let seed = [];
let restaurants = lerJSON("lfRestaurants", []);

// CARRINHO
let cart = lerJSON("lfCart", []);

// RESTAURANTE SELECIONADO
let selected = null;

// CONFIGURAÇÕES DO DELIVERY
let settings = lerJSON("lfSettings", {
  perKm: 2,
  minimum: 5,
  distance: 3,
  promoRestaurant: "",
  discount: 5
});

// ENDEREÇO
let address = localStorage.getItem("lfAddress") || "";

// FORMATAR VALORES EM REAIS
function money(n) {
  return Number(n || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// SALVAR DADOS
function save() {
  localStorage.setItem("lfCart", JSON.stringify(cart));
  localStorage.setItem("lfRestaurants", JSON.stringify(restaurants));
  localStorage.setItem("lfSettings", JSON.stringify(settings));
}

// CALCULAR DESCONTO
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
    throw erroRestaurantes;
  }

  // BUSCAR PRODUTOS
  const { data: produtos, error: erroProdutos } =
    await db.from("products").select("*");

  if (erroProdutos) {
    console.error("Erro nos produtos:", erroProdutos.message);
    throw erroProdutos;
  }

  // ORGANIZAR RESTAURANTES E PRODUTOS
  seed = (restaurantes || []).map(restaurante => ({

    id: restaurante.id,
    name: restaurante.name,
    desc: restaurante.description || "Restaurante parceiro",
    cat: restaurante.category || "Geral",
    emoji: restaurante.emoji || "🍔",
    open: restaurante.open ?? true,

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
// BLOCO 4 — MOSTRAR RESTAURANTES
// ============================================

function renderRestaurants() {

  if (!$("restaurants")) return;

  const q = $("search")
    ? $("search").value.toLowerCase()
    : "";

  const cat = $("category")
    ? $("category").value
    : "";

  $("restaurants").innerHTML = restaurants
    .filter(r =>
      (!cat || (r.cat || "Geral") === cat) &&
      (`${r.name || ""} ${r.cat || "Geral"} ${r.desc || ""}`)
        .toLowerCase().includes(q)
    )
    .map(r => `
      <article class="card">

        <div class="emoji">${escaparHTML(r.emoji || "🍔")}</div>

        <h3>${escaparHTML(r.name || "Restaurante parceiro")}</h3>

        <div class="muted">
          ${escaparHTML(r.desc || "Restaurante parceiro")}
          • ${escaparHTML(r.cat || "Geral")}
        </div>

        <p>${r.open ? "🟢 Aberto" : "🔴 Fechado"}</p>

        <button onclick="openRestaurant('${escaparHTML(r.id)}')">
          Ver cardápio
        </button>

      </article>
    `)
    .join("") || "<p>Nenhum restaurante encontrado.</p>";
}

// ATUALIZAR RESTAURANTES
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

  const r = restaurants.find(
    x => String(x.id) === String(id)
  );

  if (!r) {
    return alert("Restaurante não encontrado.");
  }

  if (!$("menu") || !$("menuTitle") || !$("products")) return;

  $("menu").classList.remove("hidden");
  $("menuTitle").textContent = r.name;

  $("products").innerHTML = (r.products || [])
    .map(p => `
      <article class="card">

        <div class="row">
          <div>
            <h3>${escaparHTML(p.name)}</h3>
            <div class="muted">${escaparHTML(p.desc)}</div>
            <p class="price">${money(p.price)}</p>
          </div>

          <button onclick="add('${escaparHTML(p.id)}')">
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

  // NÃO MISTURAR RESTAURANTES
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
// BLOCO 7 — CARRINHO E VALORES
// ============================================

function renderCart() {

  if (!$("cart") || !$("totals")) return;

  const sub = cart.reduce(
    (s, x) => s + Number(x.price) * Number(x.qty),
    0
  );

  const disc = cart.length
    ? Math.min(promo(cart[0].restaurantId), sub)
    : 0;

  const fee = cart.length
    ? Math.max(
        Number(settings.minimum),
        Number(settings.perKm) * Number(settings.distance)
      )
    : 0;

  $("cart").innerHTML = cart
    .map((x, i) => `
      <div class="row">

        <span>
          ${escaparHTML(x.name)} × ${Number(x.qty)}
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

if ($("delivery_address")) {
  $("delivery_address").value = address;
}

// SALVAR ENDEREÇO
if ($("saveAddress")) {
  $("saveAddress").onclick = () => {

    address = $("delivery_address").value.trim();

    if (!address) {
      return alert("Informe um endereço.");
    }

    localStorage.setItem("lfAddress", address);

    alert("Endereço salvo neste aparelho.");
  };
}

// VOLTAR DO CARDÁPIO
if ($("back")) {
  $("back").onclick = () => {
    $("menu").classList.add("hidden");
  };
}

// PESQUISA
if ($("search")) {
  $("search").oninput = renderRestaurants;
}

// CATEGORIAS
if ($("category")) {
  $("category").onchange = renderRestaurants;
}

// ============================================
// FIM DO BLOCO 8
// ============================================


// ============================================
// BLOCO 9 — ENVIAR PEDIDOS AO SUPABASE
// ============================================

if ($("checkout")) {

  $("checkout").onclick = async () => {

    if (!cart.length) {
      return alert("Adicione produtos ao carrinho.");
    }

    address = $("delivery_address")
      ? $("delivery_address").value.trim()
      : "";

    if (!address) {
      return alert("Informe o endereço de entrega.");
    }

    const nome = $("customer_name")
      ? $("customer_name").value.trim()
      : "";

    const telefone = $("customer_phone")
      ? $("customer_phone").value.trim()
      : "";

    if (!nome || !telefone) {
      return alert("Informe seu nome e telefone.");
    }

    // CALCULAR VALORES
    const sub = cart.reduce(
      (s, x) => s + Number(x.price) * Number(x.qty),
      0
    );

    const disc = Math.min(
      promo(cart[0].restaurantId),
      sub
    );

    const fee = Math.max(
      Number(settings.minimum),
      Number(settings.perKm) * Number(settings.distance)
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
      payment: $("payment") ? $("payment").value : "",
      notes: $("notes") ? $("notes").value.trim() : ""
    };

    // EVITAR CLIQUES DUPLICADOS
    const botao = $("checkout");
    botao.disabled = true;

    try {
// ENVIAR PEDIDO PARA O SUPABASE
const { error } = await db
  .from("orders")
  .insert([{
    order_number: order.id,
    customer_name: nome,
    customer_phone: telefone,
    restaurant_id: cart[0].restaurantId,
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

if (error) {
  console.error("Erro ao salvar pedido:", error);
  alert("Erro ao salvar pedido: " + error.message);
  return;
      }


      // GUARDAR CÓPIA LOCAL
      const orders = lerJSON("lfOrders", []);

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

    } catch (erro) {

      console.error("Erro inesperado no pedido:", erro);
      alert("Erro inesperado: " + erro.message);

    } finally {
      botao.disabled = false;
    }
  };
}



// ============================================
// BLOCO 9 — ENVIAR PEDIDOS AO SUPABASE
// ============================================

if ($("checkout")) {

  $("checkout").onclick = async () => {

    if (!cart.length) {
      return alert("Adicione produtos ao carrinho.");
    }

    address = $("delivery_address")
      ? $("delivery_address").value.trim()
      : "";

    if (!address) {
      return alert("Informe o endereço de entrega.");
    }

    const nome = $("customer_name")
      ? $("customer_name").value.trim()
      : "";

    const telefone = $("customer_phone")
      ? $("customer_phone").value.trim()
      : "";

    if (!nome || !telefone) {
      return alert("Informe seu nome e telefone.");
    }

    // VERIFICAR LOGIN DO CLIENTE
    const { data: authData, error: authError } =
      await db.auth.getUser();

    if (authError || !authData.user) {
      return alert(
        "Entre na sua conta antes de finalizar o pedido."
      );
    }

    const usuario = authData.user;

    // CALCULAR VALORES
    const sub = cart.reduce(
      (s, x) => s + Number(x.price) * Number(x.qty),
      0
    );

    const disc = Math.min(
      promo(cart[0].restaurantId),
      sub
    );

    const fee = Math.max(
      Number(settings.minimum),
      Number(settings.perKm) * Number(settings.distance)
    );

    // EVITAR CLIQUES DUPLICADOS
    const botao = $("checkout");
    botao.disabled = true;

    try {

      // SALVAR NOME E TELEFONE NO PERFIL
      const { data: perfil, error: perfilError } =
        await db
          .from("profiles")
          .update({
            name: nome,
            phone: telefone
          })
          .eq("id", usuario.id)
          .select("id")
          .maybeSingle();

      if (perfilError) {
        throw new Error(
          "Erro ao salvar perfil: " + perfilError.message
        );
      }

      if (!perfil) {
        throw new Error(
          "Perfil do cliente não encontrado."
        );
      }

      // MONTAR PEDIDO
      const order = {
        id: "LF" + Date.now(),
        address: address,
        items: cart,
        subtotal: sub,
        discount: disc,
        deliveryFee: fee,
        total: sub - disc + fee,
        payment: $("payment")
          ? $("payment").value
          : "",
        notes: $("notes")
          ? $("notes").value.trim()
          : ""
      };

      // ENVIAR PEDIDO COM ID REAL DO CLIENTE
      const { error } = await db
        .from("orders")
        .insert([{
          order_number: order.id,
          customer_id: usuario.id,
          customer_name: nome,
          customer_phone: telefone,
          restaurant_id: cart[0].restaurantId,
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

      if (error) {
        throw new Error(
          "Erro ao salvar pedido: " + error.message
        );
      }

      // GUARDAR CÓPIA LOCAL
      const orders = lerJSON("lfOrders", []);

      orders.unshift(order);

      localStorage.setItem(
        "lfOrders",
        JSON.stringify(orders)
      );

      // LIMPAR CARRINHO
      alert(
        "Pedido enviado com sucesso! Número: " + order.id
      );

      cart = [];

      save();
      renderCart();

    } catch (erro) {

      console.error("Erro no pedido:", erro);

      alert(erro.message);

    } finally {

      botao.disabled = false;
    }
  };
}




// ============================================
// BLOCO 10 — CONFIGURAÇÕES DO DELIVERY
// ============================================

function loadSettings() {

  if ($("perKm")) $("perKm").value = settings.perKm;
  if ($("minimum")) $("minimum").value = settings.minimum;
  if ($("distance")) $("distance").value = settings.distance;
  if ($("discount")) $("discount").value = settings.discount;

  if ($("promoRestaurant")) {

    $("promoRestaurant").innerHTML = restaurants
      .map(r => `
        <option value="${escaparHTML(r.id)}">
          ${escaparHTML(r.name)}
        </option>
      `)
      .join("");

    $("promoRestaurant").value = settings.promoRestaurant;
  }
}

// SALVAR CONFIGURAÇÕES
if ($("saveSettings")) {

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
}

// ============================================
// FIM DO BLOCO 10
// ============================================


// ============================================
// BLOCO 11 — EXPORTAR PEDIDOS
// ============================================

if ($("export")) {

  $("export").onclick = () => {

    const orders = lerJSON("lfOrders", []);

    const blob = new Blob(
      [JSON.stringify(orders, null, 2)],
      { type: "application/json" }
    );

    const a = document.createElement("a");

    const url = URL.createObjectURL(blob);

    a.href = url;
    a.download = "ligfood-pedidos.json";
    a.click();

    URL.revokeObjectURL(url);
  };
}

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

if ($("lang")) {

  $("lang").onchange = () => {

    if ($("welcome")) {
      $("welcome").textContent =
        translations[$("lang").value] || translations.pt;
    }
  };
}

// ============================================
// FIM DO BLOCO 12
// ============================================


// ============================================
// BLOCO 13 — CADASTRO DE CLIENTE
// ============================================

async function cadastrarLigfood() {

  const email = $("email") ? $("email").value.trim() : "";
  const senha = $("senha") ? $("senha").value : "";
  const mensagem = $("login-mensagem");

  if (!mensagem) return;

  try {

    mensagem.textContent = "Iniciando cadastro...";

    if (!email || !senha) {
      mensagem.textContent = "Digite seu e-mail e sua senha.";
      return;
    }

    if (senha.length < 6) {
      mensagem.textContent = "A senha precisa ter pelo menos 6 caracteres.";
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

  const email = $("email") ? $("email").value.trim() : "";
  const senha = $("senha") ? $("senha").value : "";
  const mensagem = $("login-mensagem");

  if (!mensagem) return;

  if (!email || !senha) {
    mensagem.textContent = "Digite seu e-mail e sua senha.";
    return;
  }

  try {

    const { error } = await db.auth.signInWithPassword({
      email: email,
      password: senha
    });

    if (error) {
      mensagem.textContent = error.message;
      return;
    }

    mensagem.textContent = "Login realizado com sucesso!";

    await verificarAdminLigfood();

  } catch (erro) {

    mensagem.textContent = "Erro no login: " + erro.message;

  }
}

window.entrarLigfood = entrarLigfood;

// ============================================
// FIM DO BLOCO 14
// ============================================


// ============================================
// BLOCO 15 — RECUPERAR SENHA
// ============================================

async function recuperarSenhaLigfood() {

  const email = $("email") ? $("email").value.trim() : "";
  const mensagem = $("login-mensagem");

  if (!mensagem) return;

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
// BLOCO 15A — PAINEL MASTER
// ============================================

// E-MAIL DO ADMINISTRADOR
const ADMIN_EMAIL = "gilrl687@gmail.com";

// NOMES DOS STATUS
const statusNomes = {
  pending: "Pendente",
  preparing: "Em preparo",
  out_for_delivery: "A caminho",
  delivered: "Entregue",
  cancelled: "Cancelado"
};

// PROTEGER TEXTOS EXIBIDOS NA TELA
function escaparHTML(valor) {

  return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[caractere]));
}

// VERIFICAR ADMINISTRADOR
async function verificarAdminLigfood() {

  const painel = $("admin-panel");

  if (!painel) return;

  const { data, error } = await db.auth.getUser();

  if (error || !data.user) {
    painel.classList.add("hidden");
    return;
  }

  const email = (data.user.email || "").toLowerCase();

  if (email === ADMIN_EMAIL.toLowerCase()) {

    painel.classList.remove("hidden");

    await carregarPedidosAdmin();

  } else {

    painel.classList.add("hidden");

  }
}

// ============================================
// BLOCO 15A.1 — ALERTA SONORO
// ============================================

let audioContextAdmin = null;
let somAdminAtivado = false;
let intervaloAlarmeAdmin = null;
let pedidosConhecidosAdmin = null;

// EMITIR BIP
function emitirBipAdmin(frequencia) {

  if (!audioContextAdmin) return;

  const oscilador = audioContextAdmin.createOscillator();
  const volume = audioContextAdmin.createGain();

  oscilador.type = "square";
  oscilador.frequency.value = frequencia;

  volume.gain.setValueAtTime(
    0.18,
    audioContextAdmin.currentTime
  );

  volume.gain.exponentialRampToValueAtTime(
    0.001,
    audioContextAdmin.currentTime + 0.25
  );

  oscilador.connect(volume);
  volume.connect(audioContextAdmin.destination);

  oscilador.start();
  oscilador.stop(audioContextAdmin.currentTime + 0.25);
}

// INICIAR ALARME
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

// ATIVAR ALERTA SONORO
if ($("admin-sound")) {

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
}

// BOTÃO PARAR
if ($("admin-stop-sound")) {
  $("admin-stop-sound").onclick = pararAlarmeAdmin;
}

// ============================================
// BLOCO 15A.2 — CARREGAR PEDIDOS
// ============================================

async function carregarPedidosAdmin() {

  const lista = $("admin-orders");

  if (!lista) return;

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

  // CONTADORES
  if ($("admin-total")) {
    $("admin-total").textContent = todos.length;
  }

  if ($("admin-pending")) {
    $("admin-pending").textContent =
      todos.filter(p => p.status === "pending").length;
  }

  if ($("admin-preparing")) {
    $("admin-preparing").textContent =
      todos.filter(p => p.status === "preparing").length;
  }

  if ($("admin-delivered")) {
    $("admin-delivered").textContent =
      todos.filter(p => p.status === "delivered").length;
  }

  if ($("admin-out-for-delivery")) {
    $("admin-out-for-delivery").textContent =
      todos.filter(p => p.status === "out_for_delivery").length;
  }

  if ($("admin-cancelled")) {
    $("admin-cancelled").textContent =
      todos.filter(p => p.status === "cancelled").length;
  }

  // DETECTAR PEDIDOS NOVOS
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

  // FILTRAR PEDIDOS
  const filtro = $("admin-filter")
    ? $("admin-filter").value
    : "all";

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

// ============================================
// BLOCO 15A.3 — ALTERAR STATUS
// ============================================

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
    return carregarPedidosAdmin();
  }

  const { error } = await db
    .from("orders")
    .update({ status: novoStatus })
    .eq("id", id);

  if (error) {

    console.error("Erro ao atualizar status:", error.message);

    alert("Não foi possível atualizar: " + error.message);

    return;
  }

  alert("Status atualizado com sucesso!");

  await carregarPedidosAdmin();
}

// DISPONIBILIZAR FUNÇÃO PARA O HTML
window.alterarStatusPedido = alterarStatusPedido;

// ATUALIZAR PEDIDOS MANUALMENTE
if ($("admin-refresh")) {
  $("admin-refresh").onclick = carregarPedidosAdmin;
}

// FILTRO
if ($("admin-filter")) {
  $("admin-filter").onchange = carregarPedidosAdmin;
}

// ATUALIZAÇÃO AUTOMÁTICA A CADA 10 SEGUNDOS
setInterval(() => {

  const painel = $("admin-panel");

  if (painel && !painel.classList.contains("hidden")) {
    carregarPedidosAdmin();
  }

}, 10000);

// ============================================
// FIM DO BLOCO 15A
// ============================================


// ============================================
// BLOCO 15B — RECUPERAÇÃO E NOVA SENHA
// ============================================

// MOSTRAR OU OCULTAR SENHA
function alternarVisibilidadeSenha(id, botao) {

  const campo = $(id);

  if (!campo || !botao) return;

  if (campo.type === "password") {

    campo.type = "text";
    botao.textContent = "Ocultar senha";

  } else {

    campo.type = "password";
    botao.textContent = "Visualizar senha";

  }
}

window.alternarVisibilidadeSenha = alternarVisibilidadeSenha;

// DETECTAR LINK DE RECUPERAÇÃO
db.auth.onAuthStateChange((evento, sessao) => {

  if (evento === "PASSWORD_RECOVERY") {

    if ($("nova-senha-area")) {
      $("nova-senha-area").classList.remove("hidden");
    }

    if ($("login-area")) {
      $("login-area").classList.add("hidden");
    }
  }

});

// SALVAR NOVA SENHA
async function salvarNovaSenhaLigfood() {

  const senha = $("nova-senha")
    ? $("nova-senha").value
    : "";

  const confirmar = $("confirmar-senha")
    ? $("confirmar-senha").value
    : "";

  const mensagem = $("nova-senha-mensagem");

  if (!mensagem) return;

  if (!senha || !confirmar) {
    mensagem.textContent = "Preencha os dois campos.";
    return;
  }

  if (senha.length < 6) {
    mensagem.textContent =
      "A senha precisa ter pelo menos 6 caracteres.";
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

async function iniciarLigfood() {

  try {

    console.log("Iniciando LIGFOOD...");

    // CARREGAR DADOS DO SUPABASE
    const dados = await carregarLigfood();

    // ATUALIZAR RESTAURANTES
    if (Array.isArray(dados)) {
      atualizarRestaurantesLigfood();
      loadSettings();
    }

    // MOSTRAR RESTAURANTES E CARRINHO
    renderRestaurants();
    renderCart();

    console.log("LIGFOOD iniciado com sucesso!");

  } catch (erro) {

    console.error("Erro ao iniciar LIGFOOD:", erro);

    renderRestaurants();
    renderCart();

    alert(
      "Não foi possível carregar os dados do LIGFOOD. Verifique o console."
    );
  }

  // VERIFICAR SESSÃO DO ADMINISTRADOR
  await verificarAdminLigfood();
}

// INICIAR APLICATIVO
iniciarLigfood();

// REGISTRAR SERVICE WORKER
if ("serviceWorker" in navigator) {

  navigator.serviceWorker
    .register("./sw.js")
    .catch(erro => {
      console.error("Erro no Service Worker:", erro);
    });
}

console.log("LIGFOOD APP.JS CARREGADO");

// ============================================
// FIM DO BLOCO 16
// ============================================

// PROTEGER TEXTOS EXIBIDOS NA TELA
function escaparHTML(valor) {

  return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[caractere]));
}

// VERIFICAR ADMINISTRADOR
async function verificarAdminLigfood() {

  const painel = $("admin-panel");

  if (!painel) return;

  const { data, error } = await db.auth.getUser();

  if (error || !data.user) {
    painel.classList.add("hidden");
    return;
  }

  const email = (data.user.email || "").toLowerCase();

  if (email === ADMIN_EMAIL.toLowerCase()) {

    painel.classList.remove("hidden");

    await carregarPedidosAdmin();

  } else {

    painel.classList.add("hidden");

  }
}

// ============================================
// BLOCO 15A.1 — ALERTA SONORO
// ============================================

let audioContextAdmin = null;
let somAdminAtivado = false;
let intervaloAlarmeAdmin = null;
let pedidosConhecidosAdmin = null;

// EMITIR BIP
function emitirBipAdmin(frequencia) {

  if (!audioContextAdmin) return;

  const oscilador = audioContextAdmin.createOscillator();
  const volume = audioContextAdmin.createGain();

  oscilador.type = "square";
  oscilador.frequency.value = frequencia;

  volume.gain.setValueAtTime(
    0.18,
    audioContextAdmin.currentTime
  );

  volume.gain.exponentialRampToValueAtTime(
    0.001,
    audioContextAdmin.currentTime + 0.25
  );

  oscilador.connect(volume);
  volume.connect(audioContextAdmin.destination);

  oscilador.start();
  oscilador.stop(audioContextAdmin.currentTime + 0.25);
}

// INICIAR ALARME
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

// ATIVAR ALERTA SONORO
if ($("admin-sound")) {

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
}

// BOTÃO PARAR
if ($("admin-stop-sound")) {
  $("admin-stop-sound").onclick = pararAlarmeAdmin;
}

// ============================================
// BLOCO 15A.2 — CARREGAR PEDIDOS
// ============================================

async function carregarPedidosAdmin() {

  const lista = $("admin-orders");

  if (!lista) return;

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

  // CONTADORES
  if ($("admin-total")) {
    $("admin-total").textContent = todos.length;
  }

  if ($("admin-pending")) {
    $("admin-pending").textContent =
      todos.filter(p => p.status === "pending").length;
  }

  if ($("admin-preparing")) {
    $("admin-preparing").textContent =
      todos.filter(p => p.status === "preparing").length;
  }

  if ($("admin-delivered")) {
    $("admin-delivered").textContent =
      todos.filter(p => p.status === "delivered").length;
  }

  if ($("admin-out-for-delivery")) {
    $("admin-out-for-delivery").textContent =
      todos.filter(p => p.status === "out_for_delivery").length;
  }

  if ($("admin-cancelled")) {
    $("admin-cancelled").textContent =
      todos.filter(p => p.status === "cancelled").length;
  }

  // DETECTAR PEDIDOS NOVOS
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

  // FILTRAR PEDIDOS
  const filtro = $("admin-filter")
    ? $("admin-filter").value
    : "all";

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

// ============================================
// BLOCO 15A.3 — ALTERAR STATUS
// ============================================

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
    return carregarPedidosAdmin();
  }

  const { error } = await db
    .from("orders")
    .update({ status: novoStatus })
    .eq("id", id);

  if (error) {

    console.error("Erro ao atualizar status:", error.message);

    alert("Não foi possível atualizar: " + error.message);

    return;
  }

  alert("Status atualizado com sucesso!");

  await carregarPedidosAdmin();
}

// DISPONIBILIZAR FUNÇÃO PARA O HTML
window.alterarStatusPedido = alterarStatusPedido;

// ATUALIZAR PEDIDOS MANUALMENTE
if ($("admin-refresh")) {
  $("admin-refresh").onclick = carregarPedidosAdmin;
}

// FILTRO
if ($("admin-filter")) {
  $("admin-filter").onchange = carregarPedidosAdmin;
}

// ATUALIZAÇÃO AUTOMÁTICA A CADA 10 SEGUNDOS
setInterval(() => {

  const painel = $("admin-panel");

  if (painel && !painel.classList.contains("hidden")) {
    carregarPedidosAdmin();
  }

}, 10000);

// ============================================
// FIM DO BLOCO 15A
// ============================================


// ============================================
// BLOCO 15B — RECUPERAÇÃO E NOVA SENHA
// ============================================

// MOSTRAR OU OCULTAR SENHA
function alternarVisibilidadeSenha(id, botao) {

  const campo = $(id);

  if (!campo || !botao) return;

  if (campo.type === "password") {

    campo.type = "text";
    botao.textContent = "Ocultar senha";

  } else {

    campo.type = "password";
    botao.textContent = "Visualizar senha";

  }
}

window.alternarVisibilidadeSenha = alternarVisibilidadeSenha;

// DETECTAR LINK DE RECUPERAÇÃO
db.auth.onAuthStateChange((evento, sessao) => {

  if (evento === "PASSWORD_RECOVERY") {

    if ($("nova-senha-area")) {
      $("nova-senha-area").classList.remove("hidden");
    }

    if ($("login-area")) {
      $("login-area").classList.add("hidden");
    }
  }

});

// SALVAR NOVA SENHA
async function salvarNovaSenhaLigfood() {

  const senha = $("nova-senha")
    ? $("nova-senha").value
    : "";

  const confirmar = $("confirmar-senha")
    ? $("confirmar-senha").value
    : "";

  const mensagem = $("nova-senha-mensagem");

  if (!mensagem) return;

  if (!senha || !confirmar) {
    mensagem.textContent = "Preencha os dois campos.";
    return;
  }

  if (senha.length < 6) {
    mensagem.textContent =
      "A senha precisa ter pelo menos 6 caracteres.";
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

async function iniciarLigfood() {

  try {

    console.log("Iniciando LIGFOOD...");

    // CARREGAR DADOS DO SUPABASE
    const dados = await carregarLigfood();

    // ATUALIZAR RESTAURANTES
    if (Array.isArray(dados)) {
      atualizarRestaurantesLigfood();
      loadSettings();
    }

    // MOSTRAR RESTAURANTES E CARRINHO
    renderRestaurants();
    renderCart();

    console.log("LIGFOOD iniciado com sucesso!");

  } catch (erro) {

    console.error("Erro ao iniciar LIGFOOD:", erro);

    renderRestaurants();
    renderCart();

    alert(
      "Não foi possível carregar os dados do LIGFOOD. Verifique o console."
    );
  }

  // VERIFICAR SESSÃO DO ADMINISTRADOR
  await verificarAdminLigfood();
}

// INICIAR APLICATIVO
iniciarLigfood();

// REGISTRAR SERVICE WORKER
if ("serviceWorker" in navigator) {

  navigator.serviceWorker
    .register("./sw.js")
    .catch(erro => {
      console.error("Erro no Service Worker:", erro);
    });
}

console.log("LIGFOOD APP.JS CARREGADO");

// ============================================
// FIM DO BLOCO 16
// ============================================
