const STAFF_ACCOUNT = "syedusman123";
const STAFF_PASSWORD = "syedu2";
const STARTING_BALANCE = 500;

let accounts = {};
let blockchain = [];
let currentUser = localStorage.getItem("childbank_currentUser") || null;
let priceInterval = null;

let stocks = {
  "CTECH": { name: "Child Tech", price: 45.20, change: 0, history: [] },
  "GREEN": { name: "Green Energy", price: 28.75, change: 0, history: [] },
  "FOODX": { name: "Food Express", price: 62.10, change: 0, history: [] },
  "AUTO":  { name: "Auto Future", price: 89.40, change: 0, history: [] },
  "BANKC": { name: "Bank Cloud", price: 35.60, change: 0, history: [] },
  "GAMEZ": { name: "Game Zone", price: 19.85, change: 0, history: [] }
};

function init() {
  const savedAccounts = localStorage.getItem("childbank_accounts");
  const savedChain = localStorage.getItem("childbank_chain");
  const savedStocks = localStorage.getItem("childbank_stocks");

  if (savedAccounts) accounts = JSON.parse(savedAccounts);
  if (savedChain) blockchain = JSON.parse(savedChain);
  else {
    blockchain = [{
      index: 0, timestamp: new Date().toISOString(), type: "GENESIS", amount: 0,
      from: "SYSTEM", to: "VAULT", note: "Child Bank started", previousHash: "0",
      hash: generateHash("GENESIS")
    }];
    saveAll();
  }

  if (savedStocks) stocks = JSON.parse(savedStocks);

  for (let s in stocks) {
    if (!stocks[s].history || stocks[s].history.length === 0) {
      stocks[s].history = Array(20).fill(stocks[s].price);
    }
  }

  updateNavbar();
  protectPages();
  setupPage();
}

function saveAll() {
  localStorage.setItem("childbank_accounts", JSON.stringify(accounts));
  localStorage.setItem("childbank_chain", JSON.stringify(blockchain));
  localStorage.setItem("childbank_stocks", JSON.stringify(stocks));
}

function generateHash(data) {
  let hash = 0;
  const str = data + Math.random().toString(36) + Date.now();
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return "0x" + Math.abs(hash).toString(16).padStart(10, "0") + Date.now().toString(16).slice(-6);
}

function addBlock(type, amount, from, to, note) {
  const prev = blockchain[blockchain.length - 1];
  const block = {
    index: blockchain.length,
    timestamp: new Date().toISOString(),
    type, amount: Number(amount), from, to, note: note || "",
    previousHash: prev.hash,
    hash: generateHash(type + amount + from + to)
  };
  blockchain.push(block);
  saveAll();
  return block;
}

function updateStockPrices() {
  for (let symbol in stocks) {
    const changePercent = (Math.random() * 5 - 2.5);
    const oldPrice = stocks[symbol].price;
    stocks[symbol].price = Math.max(1, +(oldPrice * (1 + changePercent / 100)).toFixed(2));
    stocks[symbol].change = +((stocks[symbol].price - oldPrice) / oldPrice * 100).toFixed(2);
    stocks[symbol].history.push(stocks[symbol].price);
    if (stocks[symbol].history.length > 30) stocks[symbol].history.shift();
  }
  saveAll();
}

function updateNavbar() {
  const nav = document.getElementById("nav-links");
  if (!nav) return;

  if (currentUser === "staff") {
    nav.innerHTML = `
      <a href="index.html">Home</a>
      <a href="about.html">About</a>
      <a href="staff.html">Dashboard</a>
      <a href="market.html">Stock Market</a>
      <button class="logout-btn" onclick="logout()">Logout</button>
    `;
  } else if (currentUser) {
    nav.innerHTML = `
      <a href="index.html">Home</a>
      <a href="about.html">About</a>
      <a href="user.html">My Account</a>
      <a href="market.html">Stock Market</a>
      <button class="logout-btn" onclick="logout()">Logout</button>
    `;
  } else {
    nav.innerHTML = `
      <a href="index.html">Home</a>
      <a href="about.html">About</a>
      <a href="login.html" class="btn-nav">Login / Register</a>
    `;
  }
}

function protectPages() {
  const page = window.location.pathname.split("/").pop();
  if (page === "staff.html" && currentUser !== "staff") location.href = "login.html";
  if ((page === "user.html" || page === "market.html") && !currentUser) location.href = "login.html";
}

function setupPage() {
  const page = window.location.pathname.split("/").pop();
  if (page === "staff.html") renderStaffLedger();
  if (page === "user.html") loadUserDashboard();
  if (page === "login.html") setupAuthForms();
  if (page === "market.html") {
    loadMarketPage();
    priceInterval = setInterval(() => {
      updateStockPrices();
      loadMarketPage();
    }, 4000);
  }
}

function setupAuthForms() {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  if (loginForm) {
    loginForm.addEventListener("submit", e => {
      e.preventDefault();
      const acc = document.getElementById("login-account").value.trim();
      const pass = document.getElementById("login-password").value;
      const err = document.getElementById("login-error");

      if (acc === STAFF_ACCOUNT && pass === STAFF_PASSWORD) {
        currentUser = "staff";
        localStorage.setItem("childbank_currentUser", "staff");
        if (!accounts["staff"]) {
          accounts["staff"] = { name: "Bank Staff", balance: 100000, stocks: {} };
          saveAll();
        }
        showToast("Welcome Staff!");
        setTimeout(() => location.href = "staff.html", 700);
        return;
      }

      if (accounts[acc] && accounts[acc].password === pass) {
        currentUser = acc;
        localStorage.setItem("childbank_currentUser", acc);
        showToast("Welcome " + accounts[acc].name);
        setTimeout(() => location.href = "user.html", 700);
        return;
      }
      err.textContent = "Invalid account or password";
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", e => {
      e.preventDefault();
      const name = document.getElementById("reg-name").value.trim();
      const acc = document.getElementById("reg-account").value.trim();
      const pass = document.getElementById("reg-password").value;
      const confirm = document.getElementById("reg-confirm").value;
      const err = document.getElementById("reg-error");
      const success = document.getElementById("reg-success");

      err.textContent = ""; success.textContent = "";

      if (acc.length < 4) return err.textContent = "Account number min 4 characters";
      if (acc === STAFF_ACCOUNT) return err.textContent = "Reserved for staff";
      if (accounts[acc]) return err.textContent = "Account already exists";
      if (pass.length < 4) return err.textContent = "Password min 4 characters";
      if (pass !== confirm) return err.textContent = "Passwords do not match";

      accounts[acc] = {
        name, password: pass, balance: STARTING_BALANCE, stocks: {},
        created: new Date().toISOString()
      };
      saveAll();
      addBlock("BONUS", STARTING_BALANCE, "SYSTEM", acc, "Welcome bonus 500 CB");

      success.textContent = `Account created! You received ${STARTING_BALANCE} CB`;
      setTimeout(() => {
        switchTab("login");
        document.getElementById("login-account").value = acc;
      }, 1600);
    });
  }
}

function switchTab(tab) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  event.target.classList.add("active");
  document.getElementById("login-form").style.display = tab === "login" ? "block" : "none";
  document.getElementById("register-form").style.display = tab === "register" ? "block" : "none";
  document.getElementById("login-error").textContent = "";
  document.getElementById("reg-error").textContent = "";
  document.getElementById("reg-success").textContent = "";
}

function logout() {
  currentUser = null;
  localStorage.removeItem("childbank_currentUser");
  if (priceInterval) clearInterval(priceInterval);
  location.href = "index.html";
}

function staffDeposit() {
  const amount = document.getElementById("deposit-amount").value;
  const note = document.getElementById("deposit-note").value;
  if (!amount || amount <= 0) return showToast("Enter valid amount", "error");
  addBlock("DEPOSIT", amount, "EXTERNAL", "VAULT", note);
  document.getElementById("deposit-amount").value = "";
  document.getElementById("deposit-note").value = "";
  renderStaffLedger();
  showToast(`Deposited ${formatMoney(amount)}`);
}

function staffWithdraw() {
  const amount = document.getElementById("withdraw-amount").value;
  const note = document.getElementById("withdraw-note").value;
  if (!amount || amount <= 0) return showToast("Enter valid amount", "error");
  addBlock("WITHDRAW", amount, "VAULT", "CASH", note);
  document.getElementById("withdraw-amount").value = "";
  document.getElementById("withdraw-note").value = "";
  renderStaffLedger();
  showToast(`Withdrew ${formatMoney(amount)}`);
}

function staffTransfer() {
  const to = document.getElementById("transfer-to").value.trim();
  const amount = Number(document.getElementById("transfer-amount").value);
  const note = document.getElementById("transfer-note").value;
  if (!to) return showToast("Enter account number", "error");
  if (!amount || amount <= 0) return showToast("Enter valid amount", "error");
  if (!accounts[to]) return showToast("Account does not exist", "error");

  accounts[to].balance += amount;
  addBlock("TRANSFER", amount, "VAULT", to, note);
  saveAll();
  document.getElementById("transfer-to").value = "";
  document.getElementById("transfer-amount").value = "";
  document.getElementById("transfer-note").value = "";
  renderStaffLedger();
  showToast(`Transferred ${formatMoney(amount)} to ${to}`);
}

function addNewStock() {
  const symbol = document.getElementById("new-stock-symbol").value.trim().toUpperCase();
  const name = document.getElementById("new-stock-name").value.trim();
  const price = Number(document.getElementById("new-stock-price").value);

  if (!symbol || symbol.length < 2) return showToast("Enter valid symbol (min 2 letters)", "error");
  if (!name) return showToast("Enter company name", "error");
  if (!price || price <= 0) return showToast("Enter valid starting price", "error");
  if (stocks[symbol]) return showToast("This stock symbol already exists", "error");

  stocks[symbol] = {
    name: name,
    price: price,
    change: 0,
    history: Array(20).fill(price)
  };
  saveAll();

  document.getElementById("new-stock-symbol").value = "";
  document.getElementById("new-stock-name").value = "";
  document.getElementById("new-stock-price").value = "";

  showToast(`New stock ${symbol} added successfully!`);
  addBlock("NEW_STOCK", price, "STAFF", symbol, `Added new company: ${name}`);
}

function userTransfer() {
  const to = document.getElementById("user-transfer-to").value.trim();
  const amount = Number(document.getElementById("user-transfer-amount").value);
  const note = document.getElementById("user-transfer-note").value;

  if (!to) return showToast("Enter recipient account number", "error");
  if (!amount || amount <= 0) return showToast("Enter valid amount", "error");
  if (to === currentUser) return showToast("You cannot transfer to yourself", "error");
  if (!accounts[to]) return showToast("Recipient account does not exist", "error");

  const user = accounts[currentUser];
  if (user.balance < amount) return showToast("Insufficient balance", "error");

  user.balance -= amount;
  accounts[to].balance += amount;

  addBlock("P2P", amount, currentUser, to, note || "Person to person transfer");
  saveAll();

  document.getElementById("user-transfer-to").value = "";
  document.getElementById("user-transfer-amount").value = "";
  document.getElementById("user-transfer-note").value = "";

  document.getElementById("user-balance").textContent = formatMoney(user.balance);
  renderUserLedger(currentUser);

  showToast(`Successfully sent ${formatMoney(amount)} to ${to}`);
}

function loadMarketPage() {
  const userKey = currentUser === "staff" ? "staff" : currentUser;
  if (!accounts[userKey]) {
    accounts[userKey] = { name: "Bank Staff", balance: 100000, stocks: {} };
    saveAll();
  }
  const user = accounts[userKey];
  document.getElementById("market-balance").textContent = formatMoney(user.balance);

  const grid = document.getElementById("stocks-grid");
  grid.innerHTML = "";

  for (let symbol in stocks) {
    const s = stocks[symbol];
    const changeClass = s.change >= 0 ? "up" : "down";
    const changeSign = s.change >= 0 ? "+" : "";
    const owned = user.stocks[symbol] || 0;

    grid.innerHTML += `
      <div class="panel stock-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
          <div>
            <h3 style="margin:0;">${symbol}</h3>
            <div style="font-size:0.85rem; color:rgba(255,255,255,0.5);">${s.name}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:1.35rem; font-weight:600;">${s.price.toFixed(2)} CB</div>
            <div class="stock-change \( {changeClass}"> \){changeSign}${s.change}%</div>
          </div>
        </div>

        <canvas id="chart-${symbol}" width="300" height="80"></canvas>

        <div style="font-size:0.85rem; color:rgba(255,255,255,0.55); margin-bottom:10px;">
          You own: <strong>${owned}</strong> shares
        </div>

        <div style="display:flex; gap:8px; margin-bottom:8px;">
          <input type="number" id="buy-${symbol}" placeholder="Qty" min="1" style="margin:0; flex:1;">
          <button class="btn" style="width:auto; padding:11px 16px;" onclick="buyStock('${symbol}')">Buy</button>
        </div>
        <div style="display:flex; gap:8px;">
          <input type="number" id="sell-${symbol}" placeholder="Qty" min="1" style="margin:0; flex:1;">
          <button class="btn" style="width:auto; padding:11px 16px; background:linear-gradient(135deg,#fd79a8,#e17055);" onclick="sellStock('${symbol}')">Sell</button>
        </div>
      </div>
    `;
  }

  setTimeout(() => {
    for (let symbol in stocks) drawChart(symbol);
  }, 50);

  renderPortfolio();
}

function drawChart(symbol) {
  const canvas = document.getElementById(`chart-${symbol}`);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const history = stocks[symbol].history;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;

  ctx.beginPath();
  ctx.strokeStyle = stocks[symbol].change >= 0 ? "#00cec9" : "#fd79a8";
  ctx.lineWidth = 2;

  history.forEach((price, i) => {
    const x = (i / (history.length - 1)) * w;
    const y = h - ((price - min) / range) * (h - 10) - 5;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = stocks[symbol].change >= 0 ? "rgba(0,206,201,0.1)" : "rgba(253,121,168,0.1)";
  ctx.fill();
}

function buyStock(symbol) {
  const qty = Number(document.getElementById(`buy-${symbol}`).value);
  if (!qty || qty <= 0) return showToast("Enter valid quantity", "error");

  const userKey = currentUser === "staff" ? "staff" : currentUser;
  const user = accounts[userKey];
  const totalCost = stocks[symbol].price * qty;

  if (user.balance < totalCost) return showToast("Insufficient balance", "error");

  user.balance -= totalCost;
  if (!user.stocks[symbol]) user.stocks[symbol] = 0;
  user.stocks[symbol] += qty;

  addBlock("BUY", totalCost, userKey, symbol, `Bought ${qty} ${symbol}`);
  saveAll();
  document.getElementById(`buy-${symbol}`).value = "";
  showToast(`Bought ${qty} ${symbol}`);
  loadMarketPage();
}

function sellStock(symbol) {
  const qty = Number(document.getElementById(`sell-${symbol}`).value);
  if (!qty || qty <= 0) return showToast("Enter valid quantity", "error");

  const userKey = currentUser === "staff" ? "staff" : currentUser;
  const user = accounts[userKey];
  const owned = user.stocks[symbol] || 0;

  if (owned < qty) return showToast("Not enough shares", "error");

  const totalValue = stocks[symbol].price * qty;
  user.balance += totalValue;
  user.stocks[symbol] -= qty;
  if (user.stocks[symbol] <= 0) delete user.stocks[symbol];

  addBlock("SELL", totalValue, symbol, userKey, `Sold ${qty} ${symbol}`);
  saveAll();
  document.getElementById(`sell-${symbol}`).value = "";
  showToast(`Sold ${qty} ${symbol}`);
  loadMarketPage();
}

function renderPortfolio() {
  const list = document.getElementById("portfolio-list");
  const userKey = currentUser === "staff" ? "staff" : currentUser;
  const user = accounts[userKey];
  const holdings = user.stocks || {};
  const symbols = Object.keys(holdings).filter(s => holdings[s] > 0);

  if (symbols.length === 0) {
    list.innerHTML = '<div class="empty">You don\'t own any stocks yet</div>';
    return;
  }

  let totalValue = 0;
  let html = "";
  symbols.forEach(symbol => {
    const qty = holdings[symbol];
    const value = qty * stocks[symbol].price;
    totalValue += value;
    html += `
      <div class="tx-item">
        <div class="type buy">
          <span>${symbol} • ${stocks[symbol].name}</span>
          <span>${formatMoney(value)}</span>
        </div>
        <div>${qty} shares × ${stocks[symbol].price.toFixed(2)} CB</div>
      </div>
    `;
  });
  list.innerHTML = `<div style="margin-bottom:12px;font-weight:500;">Total Portfolio: <span style="color:#00cec9">${formatMoney(totalValue)}</span></div>` + html;
}

function renderStaffLedger() {
  const list = document.getElementById("staff-tx-list");
  if (!list) return;
  const txs = blockchain.filter(b => b.type !== "GENESIS").reverse();
  if (!txs.length) {
    list.innerHTML = '<div class="empty">No transactions yet</div>';
    return;
  }
  list.innerHTML = txs.map(b => `
    <div class="tx-item">
      <div class="type ${b.type.toLowerCase()}">
        <span>${b.type} • ${formatMoney(b.amount)}</span>
        <span class="time">${formatTime(b.timestamp)}</span>
      </div>
      <div>From: <strong>\( {b.from}</strong> → To: <strong> \){b.to}</strong></div>
      ${b.note ? `<div style="opacity:0.7;margin-top:3px">📝 ${b.note}</div>` : ""}
      <div class="hash">Hash: ${b.hash}<br>Prev: ${b.previousHash}</div>
    </div>
  `).join("");
}

function loadUserDashboard() {
  if (!currentUser || currentUser === "staff") return;
  const acc = accounts[currentUser];
  if (!acc) return logout();
  document.getElementById("user-account-display").textContent = currentUser;
  document.getElementById("user-name-display").textContent = acc.name;
  document.getElementById("user-balance").textContent = formatMoney(acc.balance);
  renderUserLedger(currentUser);
}

function renderUserLedger(account) {
  const list = document.getElementById("user-tx-list");
  if (!list) return;
  const txs = blockchain.filter(b => b.type !== "GENESIS" && (b.to === account || b.from === account)).reverse();
  if (!txs.length) {
    list.innerHTML = '<div class="empty">No transactions yet</div>';
    return;
  }
  list.innerHTML = txs.map(b => `
    <div class="tx-item">
      <div class="type ${b.type.toLowerCase()}">
        <span>${b.type} • ${formatMoney(b.amount)}</span>
        <span class="time">${formatTime(b.timestamp)}</span>
      </div>
      <div>From: <strong>\( {b.from}</strong> → To: <strong> \){b.to}</strong></div>
      ${b.note ? `<div style="opacity:0.7;margin-top:3px">📝 ${b.note}</div>` : ""}
      <div class="hash">Hash: ${b.hash}</div>
    </div>
  `).join("");
}

function showToast(msg, type = "success") {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.className = "toast " + type + " show";
  setTimeout(() => t.classList.remove("show"), 3000);
}

function formatMoney(n) {
  return Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + " CB";
}

function formatTime(iso) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

document.addEve