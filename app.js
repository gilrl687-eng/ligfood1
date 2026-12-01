const $=id=>document.getElementById(id);
const SUPABASE_URL = "https://ryszmumxctwqlrhiiqsl.supabase.co"
const SUPABASE_KEY = "sb_publishable_vQjFY_szXjatWQwXMM5t9Q_IkglTXYm"
window.ligfoodTeste = "LIGFOOD_SUPABASE_TESTE";
console.log("SUPABASE CDN:", window.supabase);



// ============================================
// LIGFOOD - BLOCO 1
// FUNÇÃO: CONECTAR AO SUPABASE
// ============================================

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ============================================
// FIM DO BLOCO 1
// ============================================


// ============================================
// LIGFOOD - BLOCO 2
// FUNÇÃO: ARMAZENAR RESTAURANTES E PRODUTOS
// ============================================

let seed = [];

// ============================================
// INÍCIO: CARREGAR DADOS DO SUPABASE
// ============================================

async function carregarLigfood() {

  // BUSCAR RESTAURANTES
  const { data: restaurantes, error: erroRestaurantes } =
    await db.from("restaurants").select("*");

  if (erroRestaurantes) {
    console.error("Erro nos restaurantes:", erroRestaurantes.message);
    return;
  }

  // BUSCAR PRODUTOS
  const { data: produtos, error: erroProdutos } =
    await db.from("products").select("*");

  if (erroProdutos) {
    console.error("Erro nos produtos:", erroProdutos.message);
    return;
  }

  

// ============================================
// FIM DO BLOCO 2
// ============================================


// ============================================
// BLOCO 3 - TESTAR CONEXÃO
// ============================================

db.from("restaurants")
  .select("*")
  .then(({ data, error }) => {
    if (error) {
      console.error("Erro Supabase:", error.message);
    } else {
      console.log("LIGFOOD conectado!", data);
    }
  });

// ============================================
// FIM DO BLOCO 3
// ============================================

// ============================================
// INÍCIO - ORGANIZAR RESTAURANTES E PRODUTOS
// ============================================

seed = restaurantes.map(restaurante => ({
  id: restaurante.id,
  name: restaurante.name,
  desc: restaurante.description || "Restaurante parceiro",
  cat:  "Geral",
  emoji: restaurante.emoji || "🍔",
  open: restaurante.open ?? true,

  // INÍCIO — PRODUTOS VINCULADOS AO RESTAURANTE
open: restaurante.open ?? true,

products: produtos
  .filter(produto => produto.restaurant_id === restaurante.id)
  .map(produto => ({
    id: produto.id,
    name: produto.name,
    desc: produto.description || "Produto disponível",
    price: Number(produto.price)
  }))
// FIM — PRODUTOS VINCULADOS AO RESTAURANTE
}));

// ============================================
// FIM - ORGANIZAR RESTAURANTES E PRODUTOS
// ============================================

console.log("LIGFOOD carregado:", seed);
return seed;
}

let restaurants=JSON.parse(localStorage.lfRestaurants||"null")||seed;
let cart=JSON.parse(localStorage.lfCart||"[]"), selected=null;
let settings=JSON.parse(localStorage.lfSettings||'{"perKm":2,"minimum":5,"distance":3,"promoRestaurant":1,"discount":5}');
let address=localStorage.lfAddress||"";
$("delivery_address").value=address;
function money(n){return n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}
function save(){localStorage.lfCart=JSON.stringify(cart);localStorage.lfRestaurants=JSON.stringify(restaurants);localStorage.lfSettings=JSON.stringify(settings)}
function promo(id){return Number(settings.promoRestaurant)===id?Number(settings.discount)||0:0}
// ============================================
// LIGFOOD - BLOCO 2.2
// FUNÇÃO: MOSTRAR RESTAURANTES NA TELA
// ============================================

function renderRestaurants() {

  const q = $("search").value.toLowerCase();
  const cat = $("category").value;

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
    `).join("") || "<p>Nenhum restaurante encontrado.</p>";

}

// ============================================
// FIM DO BLOCO 2.2
// ============================================
// ============================================
// LIGFOOD - BLOCO 2.1
// FUNÇÃO: ATUALIZAR A LISTA DE RESTAURANTES
// ============================================

function atualizarRestaurantesLigfood() {

  restaurants = seed;

  // Salvar restaurantes no aparelho
  localStorage.lfRestaurants = JSON.stringify(seed);

  // Atualizar a tela
  renderRestaurants();
}

// ============================================
// FIM DO BLOCO 2.1
// ============================================
  
function openRestaurant(id){selected=id;let r=restaurants.find(x=>x.id===id);$("menu").classList.remove("hidden");$("menuTitle").textContent=r.name;$("products").innerHTML=r.products.map(p=>`<article class="card"><div class="row"><div><h3>${p.name}</h3><div class="muted">${p.desc}</div><p class="price">${money(p.price)}</p></div><button onclick="add('${p.id}')">Adicionar</button></div></article>`).join("");$("menu").scrollIntoView({behavior:"smooth"});}
function add(id){let r=restaurants.find(x=>x.id===selected),p=r.products.find(x=>x.id===id);if(cart.length&&cart[0].restaurantId!==selected){if(!confirm("Seu carrinho tem produtos de outro restaurante. Deseja esvaziar e começar outro pedido?"))return;cart=[]}let line=cart.find(x=>x.productId===id);if(line)line.qty++;else cart.push({restaurantId:selected,restaurant:r.name,productId:id,name:p.name,price:p.price,qty:1});save();renderCart()}
function renderCart(){let sub=cart.reduce((s,x)=>s+x.price*x.qty,0),disc=cart.length?Math.min(promo(cart[0].restaurantId),sub):0,fee=cart.length?Math.max(settings.minimum,settings.perKm*settings.distance):0;$("cart").innerHTML=cart.map((x,i)=>`<div class="row"><span>${x.name} × ${x.qty}<br><small>${money(x.price)}</small></span><span><button onclick="qty(${i},-1)">−</button> <button onclick="qty(${i},1)">+</button></span></div>`).join("")||"<p class='muted'>Seu carrinho está vazio.</p>";$("totals").innerHTML=`<hr><p class="row"><span>Subtotal</span><b>${money(sub)}</b></p><p class="row"><span>Desconto</span><b>− ${money(disc)}</b></p><p class="row"><span>Entrega (estimativa)</span><b>${money(fee)}</b></p><p class="row"><strong>Total</strong><strong>${money(Math.max(0,sub-disc)+fee)}</strong></p>`}
function qty(i,n){cart[i].qty+=n;if(cart[i].qty<=0)cart.splice(i,1);save();renderCart()}
$("saveAddress").onclick=()=>{address=$("delivery_address").value.trim();localStorage.lfAddress=address;alert(address?"Endereço salvo neste aparelho.":"Informe um endereço.")};
$("back").onclick=()=>{$("menu").classList.add("hidden")};
$("search").oninput=renderRestaurants;$("category").onchange=renderRestaurants;
// ============================================
// LIGFOOD - BLOCO 4
// FUNÇÃO: SALVAR PEDIDOS NO SUPABASE
// ============================================

$("checkout").onclick = async () => {

  if (!cart.length) {
    return alert("Adicione produtos ao carrinho.");
  }

  if (!address) {
    return alert("Informe o endereço de entrega.");
  }

  // CALCULAR VALORES DO PEDIDO
  let sub = cart.reduce((s, x) => s + x.price * x.qty, 0);
  let disc = Math.min(promo(cart[0].restaurantId), sub);
  let fee = Math.max(settings.minimum, settings.perKm * settings.distance);

  // MONTAR PEDIDO
  let order = {
    id: "LF" + Date.now(),
    delivery_address: address,
    items: cart,
    subtotal: sub,
    discount: disc,
    deliveryFee: fee,
    total: sub - disc + fee,
    payment: $("payment").value,
    change: $("change").value,
    notes: $("notes").value
  };

  // ENVIAR PEDIDO PARA O SUPABASE
  const { error } = await db
    .from("orders")
    .insert([{
      order_number: order.id,
      delivery_address: order.delivery_address,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      delivery_fee: order.deliveryFee,
      total: order.total,
      payment: order.payment,
      
      notes: order.notes,
      status: "Recebido"
    }]);

  // VERIFICAR SE HOUVE ERRO
  if (error) {
    console.error("Erro ao salvar pedido:", error);
    alert("Não foi possível salvar o pedido: " + error.message);
    return;
  }

  // GUARDAR CÓPIA NO APARELHO
  let orders = JSON.parse(localStorage.lfOrders || "[]");
  orders.unshift(order);
  localStorage.lfOrders = JSON.stringify(orders);

  // LIMPAR CARRINHO APÓS SALVAR
  alert("Pedido enviado com sucesso! Número: " + order.id);

  cart = [];
  save();
  renderCart();
};

// ============================================
// FIM DO BLOCO 4
// ============================================
//$("payment").onchange=()=>$("changeWrap").classList.toggle("hidden",$("payment").value!=="Dinheiro");
$("checkout").onclick=()=>{if(!cart.length)return alert("Adicione produtos ao carrinho.");if(!address)return alert("Informe o endereço de entrega.");let sub=cart.reduce((s,x)=>s+x.price*x.qty,0),disc=Math.min(promo(cart[0].restaurantId),sub),fee=Math.max(settings.minimum,settings.perKm*settings.distance);let order={id:"LF"+Date.now(),createdAt:new Date().toISOString(),address,items:cart,subtotal:sub,discount:disc,deliveryFee:fee,total:sub-disc+fee,payment:$("payment").value,change:$("change").value,notes:$("notes").value,status:"Recebido (demonstração)"};let orders=JSON.parse(localStorage.lfOrders||"[]");orders.unshift(order);localStorage.lfOrders=JSON.stringify(orders);alert("Pedido de demonstração registrado neste aparelho. ID: "+order.id+"\\nPara pedidos reais, configure o backend e notificações.");cart=[];save();renderCart()};
function loadSettings(){ $("perKm").value=settings.perKm;$("minimum").value=settings.minimum;$("distance").value=settings.distance;$("discount").value=settings.discount;$("promoRestaurant").innerHTML=restaurants.map(r=>`<option value="${r.id}">${r.name}</option>`).join("");$("promoRestaurant").value=settings.promoRestaurant}
$("saveSettings").onclick=()=>{settings={perKm:+$("perKm").value,minimum:+$("minimum").value,distance:+$("distance").value,promoRestaurant:+$("promoRestaurant").value,discount:+$("discount").value};save();renderRestaurants();renderCart();alert("Configurações de demonstração salvas.")};
$("export").onclick=()=>{let blob=new Blob([JSON.stringify(JSON.parse(localStorage.lfOrders||"[]"),null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="ligfood-pedidos-teste.json";a.click();URL.revokeObjectURL(a.href)};
const translations={pt:"Peça fácil. Receba rápido.",en:"Order easily. Get it fast.",es:"Pide fácil. Recibe rápido.",fr:"Commandez facilement. Recevez rapidement.",it:"Ordina facilmente. Ricevi velocemente."};
$("lang").onchange=()=>{$("welcome").textContent=translations[$("lang").value]};
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});

async function cadastrarLigfood() {
  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;
  const mensagem = document.getElementById("login-mensagem");

  try {
    mensagem.textContent = "Iniciando cadastro...";

    if (!email || !senha) {
      mensagem.textContent = "Digite seu e-mail e sua senha.";
      return;
    }

    if (!window.supabase || !db) {
      mensagem.textContent = "Erro: conexão Supabase não carregada.";
      return;
    }

    const { data, error } = await db.auth.signUp({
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

async function entrarLigfood() {
  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;
  const mensagem = document.getElementById("login-mensagem");

  const { error } = await db.auth.signInWithPassword({
    email: email,
    password: senha
  });

  if (error) {
    mensagem.textContent = error.message;
    return;
  }

  mensagem.textContent = "Login realizado com sucesso!";
}

window.entrarLigfood = entrarLigfood;


async function recuperarSenhaLigfood() {
  const email = document.getElementById("email").value.trim();
  const mensagem = document.getElementById("login-mensagem");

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
// LIGFOOD - BLOCO 5
// FUNÇÃO: CARREGAR RESTAURANTES DO SUPABASE
// ============================================

// INÍCIO — CARREGAR E VALIDAR OS DADOS
carregarLigfood()
  .then((dados) => {
    if (Array.isArray(dados)) {
      atualizarRestaurantesLigfood();
    } else {
      console.error("Falha no carregamento. Lista local preservada.");
    }
  })
  .catch((erro) => {
    console.error("Erro ao carregar LIGFOOD:", erro);
  });
// FIM — CARREGAR E VALIDAR OS DADOS

// ============================================
// FIM DO BLOCO 5
// ============================================




carregarLigfood().then(() => {
  atualizarRestaurantesLigfood();
});

// ============================================
// FIM DO BLOCO 5
// ============================================
console.log("LIGFOOD APP.JS CARREGOU");


// ============================================
// LIGFOOD - CORREÇÃO DO BOTÃO FINALIZAR PEDIDO
// FUNÇÃO: ENVIAR O PEDIDO PARA O SUPABASE
// ============================================

$("checkout").onclick = async () => {
  if (!cart.length) return alert("Adicione produtos ao carrinho.");
  if (!address) return alert("Informe o endereço de entrega.");

  // CALCULAR VALORES DO PEDIDO
  let sub = cart.reduce((s, x) => s + x.price * x.qty, 0);
  let disc = Math.min(promo(cart[0].restaurantId), sub);
  let fee = Math.max(settings.minimum, settings.perKm * settings.distance);

  // MONTAR PEDIDO
  let order = {
    id: "LF" + Date.now(),
    address,
    items: cart,
    subtotal: sub,
    discount: disc,
    deliveryFee: fee,
    total: sub - disc + fee,
    payment: $("payment").value,
    change: $("change").value,
    notes: $("notes").value
  };

  // ENVIAR PEDIDO PARA O SUPABASE
  const { error } = await db.from("orders").insert([{
    order_number: order.id,
    delivery_address: order.address,
    items: order.items,
    subtotal: order.subtotal,
    discount: order.discount,
    delivery_fee: order.deliveryFee,
    total: order.total,
    payment: order.payment,
    
    notes: order.notes,
    status: "Recebido"
  }]);

  // VERIFICAR SE HOUVE ERRO
  if (error) {
    console.error("Erro ao salvar pedido:", error);
    return alert("Erro ao salvar pedido: " + error.message);
  }

  // GUARDAR CÓPIA NO APARELHO E LIMPAR CARRINHO
  let orders = JSON.parse(localStorage.lfOrders || "[]");
  orders.unshift(order);
  localStorage.lfOrders = JSON.stringify(orders);

  alert("Pedido enviado com sucesso! Número: " + order.id);
  cart = [];
  save();
  renderCart();
};

// ============================================
// FIM DA CORREÇÃO DO BOTÃO
// ============================================

