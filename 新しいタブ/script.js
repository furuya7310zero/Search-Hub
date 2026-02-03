/**
 * Search Hub v6 - Core Script
 */

const Engines = {
    google: { n: 'Google', u: 'https://www.google.com/search?q=', c: '#4285f4' },
    bing: { n: 'Bing', u: 'https://www.bing.com/search?q=', c: '#00a1ff' }
};

const Hub = {
    // ローカルストレージから設定を読み込み
    settings: JSON.parse(localStorage.getItem('sh_st_v6')) || { 
        engine: 'google', 
        bg: true, 
        dark: false, 
        bms: [{n:'ロイロノート', u:'https://edu.loilo.tv/jp/'}] 
    },

    init() {
        this.applyAllSettings();
        this.renderBM();
        this.fetchWeather();
        this.fetchNews();
        this.renderEngines();
        
        // ニュースページ(news.html)にいる場合は全件取得を実行
        if (document.getElementById('fullNewsList')) {
            this.fetchFullNews();
        }
    },

    // 設定の反映（背景・テーマ）
    applyAllSettings() {
        // 背景画像
        const bgCheck = document.getElementById('bgToggle');
        if (bgCheck) bgCheck.checked = this.settings.bg;
        document.body.style.backgroundImage = this.settings.bg ? 
            "url('https://bing.biturl.top/?resolution=1920&format=image&index=0&mkt=ja-JP')" : "none";

        // ダークモード
        const darkCheck = document.getElementById('darkToggle');
        if (darkCheck) darkCheck.checked = this.settings.dark;
        document.documentElement.setAttribute('data-theme', this.settings.dark ? 'dark' : 'light');
    },

    // 検索実行
    search() {
        const input = document.getElementById('searchInput');
        const q = input.value.trim();
        if (!q) return;

        // URLっぽい場合は直接飛ぶ
        if (q.startsWith('http') || (q.includes('.') && !q.includes(' '))) {
            location.href = q.startsWith('http') ? q : 'https://' + q;
        } else {
            location.href = Engines[this.settings.engine].u + encodeURIComponent(q);
        }
    },

    // サイドメニュー開閉
    toggleMenu() {
        const drawer = document.getElementById('drawer');
        const overlay = document.getElementById('overlay');
        if (drawer && overlay) {
            drawer.classList.toggle('open');
            overlay.classList.toggle('visible');
        }
    },

    // 背景切り替え
    updateBg() {
        this.settings.bg = document.getElementById('bgToggle').checked;
        this.applyAllSettings();
        this.save();
    },

    // テーマ切り替え
    toggleTheme() {
        this.settings.dark = document.getElementById('darkToggle').checked;
        this.applyAllSettings();
        this.save();
    },

    // ブックマークの描画
    renderBM() {
        const grid = document.getElementById('bmGrid');
        if (!grid) return;

        grid.innerHTML = this.settings.bms.map((b, i) => `
            <div class="grid-item" onclick="location.href='${b.u}'">
                <div style="position:relative; width:100%; display:flex; flex-direction:column; align-items:center;">
                    <img src="https://www.google.com/s2/favicons?sz=64&domain=${new URL(b.u).hostname}" width="32" height="32" onerror="this.src='https://www.google.com/s2/favicons?sz=64&domain=google.com'">
                    <span style="font-size:12px; font-weight:bold; margin-top:8px;">${b.n}</span>
                    <button onclick="event.stopPropagation(); Hub.removeBM(${i})" style="position:absolute; top:-15px; right:-10px; border:none; background:none; cursor:pointer; opacity:0; transition:0.2s;" class="del-btn">✕</button>
                </div>
            </div>
        `).join('') + `
            <div class="grid-item" onclick="Hub.addBM()" style="border:2px dashed var(--border); opacity:0.6;">
                <span style="font-size:24px;">＋</span>
                <span style="font-size:10px; font-weight:bold;">追加</span>
            </div>
        `;
    },

    addBM() {
        const n = prompt("サイト名を入力:");
        const u = prompt("URLを入力:", "https://");
        if (n && u) {
            this.settings.bms.push({ n, u });
            this.save();
            this.renderBM();
        }
    },

    removeBM(index) {
        if (confirm("削除しますか？")) {
            this.settings.bms.splice(index, 1);
            this.save();
            this.renderBM();
        }
    },

    // 天気取得
    fetchWeather() {
        // 岩手県一関市の座標
        fetch('https://api.open-meteo.com/v1/forecast?latitude=38.93&longitude=141.13&current=temperature_2m&timezone=auto')
            .then(r => r.json())
            .then(d => {
                const temp = Math.round(d.current.temperature_2m);
                const tempEl = document.getElementById('wTemp');
                if (tempEl) tempEl.innerText = temp + "°C";
            }).catch(e => console.error("Weather error:", e));
    },

    // ニュース取得 (メインメニュー用 4件)
    fetchNews(manual = false) {
        const list = document.getElementById('newsList');
        if (!list) return;

        if (manual) {
            list.innerHTML = '<div style="padding:20px; text-align:center; font-size:12px; opacity:0.5;">更新中...</div>';
            const btn = document.querySelector('.reload-btn');
            if (btn) btn.style.transform = 'rotate(360deg)';
        }

        fetch('https://api.rss2json.com/v1/api.json?rss_url=https://news.google.com/rss?hl=ja&gl=JP&ceid=JP:ja')
            .then(r => r.json())
            .then(d => {
                list.innerHTML = d.items.slice(0, 4).map(i => `
                    <a href="${i.link}" class="news-item" target="_blank">${i.title}</a>
                `).join('');
            }).catch(() => {
                list.innerHTML = '<div style="padding:20px; font-size:12px; opacity:0.5;">取得できませんでした</div>';
            });
    },

    // ニュース取得 (ニュースページ用 全件)
    fetchFullNews() {
        const list = document.getElementById('fullNewsList');
        if (!list) return;

        fetch('https://api.rss2json.com/v1/api.json?rss_url=https://news.google.com/rss?hl=ja&gl=JP&ceid=JP:ja')
            .then(r => r.json())
            .then(d => {
                list.innerHTML = d.items.map(i => `
                    <a href="${i.link}" class="list-item" target="_blank">
                        <h3>${i.title}</h3>
                        <p>${i.pubDate}</p>
                    </a>
                `).join('');
            });
    },

    // 検索エンジンの設定描画
    renderEngines() {
        const container = document.getElementById('engineContainer');
        if (!container) return;

        container.innerHTML = Object.keys(Engines).map(k => `
            <button onclick="Hub.switchEngine('${k}')" style="
                padding:12px; border-radius:10px; border:1px solid var(--border); 
                background:${this.settings.engine === k ? 'var(--hover)' : 'var(--card)'}; 
                color:var(--text); cursor:pointer; font-weight:bold; transition:0.2s;">
                ${Engines[k].n}
            </button>
        `).join('');
    },

    switchEngine(k) {
        this.settings.engine = k;
        this.save();
        this.renderEngines();
    },

    save() {
        localStorage.setItem('sh_st_v6', JSON.stringify(this.settings));
    }
};

// 起動
window.onload = () => Hub.init();