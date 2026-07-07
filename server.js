// worker.js - Versão Cloudflare Workers
// Coloque este código no lugar do seu server.js

import cheerio from 'cheerio';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // ========== ROTA DE PESQUISA ==========
    // GET /api/search/:query
    if (path.startsWith('/api/search/')) {
      try {
        const query = path.split('/api/search/')[1];
        const searchUrl = `https://animesonlinecc.to/search/${query}`;
        
        // Faz a requisição para o site
        const response = await fetch(searchUrl);
        const html = await response.text();
        
        // Carrega o HTML no Cheerio (igual ao Jsoup)
        const $ = cheerio.load(html);
        
        // Seleciona todos os artigos (igual ao seu código Java)
        const animes = [];
        $('article.item').each((i, element) => {
          const titulo = $(element).find('div.data h3 a').text() || 'Sem título';
          const link = $(element).find('div.data h3 a').attr('href') || '';
          const imagem = $(element).find('div.poster img').attr('src') || '';
          const nota = $(element).find('div.rating').text().trim() || 'N/A';
          
          animes.push({ 
            title: titulo, 
            link: link, 
            image: imagem, 
            rating: nota 
          });
        });
        
        // Retorna os dados em JSON (igual ao seu Gson)
        return new Response(JSON.stringify(animes), {
          headers: { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*' 
          }
        });
        
      } catch (error) {
        return new Response(JSON.stringify({ erro: 'Erro na busca: ' + error.message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // ========== ROTA DE EPISÓDIOS ==========
    // GET /api/episodes/:url
    if (path.startsWith('/api/episodes/')) {
      try {
        const animeUrl = decodeURIComponent(path.split('/api/episodes/')[1]);
        
        // Faz a requisição para a página do anime
        const response = await fetch(animeUrl);
        const html = await response.text();
        const $ = cheerio.load(html);
        
        const episodios = [];
        
        // Pega cada bloco de temporada (igual div.se-c)
        $('div.se-c').each((i, bloco) => {
          const nomeTemporada = $(bloco).find('span.title').text().trim();
          
          if (nomeTemporada) {
            // Adiciona o cabeçalho da temporada
            episodios.push({
              isHeader: true,
              title: `🎬 ${nomeTemporada}`,
              link: '',
              image: ''
            });
          }
          
          // Pega os episódios dessa temporada (igual ul.episodios li)
          $(bloco).find('ul.episodios li').each((j, ep) => {
            const titulo = $(ep).find('div.episodiotitle a').text() || 'Sem título';
            const link = $(ep).find('div.episodiotitle a').attr('href') || '';
            const imagem = $(ep).find('div.imagen img').attr('src') || '';
            
            episodios.push({
              isHeader: false,
              title: `    🔹 ${titulo}`,
              link: link,
              image: imagem
            });
          });
        });
        
        return new Response(JSON.stringify(episodios), {
          headers: { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*' 
          }
        });
        
      } catch (error) {
        return new Response(JSON.stringify({ erro: 'Erro nos episódios: ' + error.message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // ========== ROTA DOS PLAYERS ==========
    // GET /api/players/:episodeUrl
    if (path.startsWith('/api/players/')) {
      try {
        const episodeUrl = decodeURIComponent(path.split('/api/players/')[1]);
        
        // Faz a requisição para a página do episódio
        const response = await fetch(episodeUrl);
        const html = await response.text();
        const $ = cheerio.load(html);
        
        const players = [];
        
        // Pega todos os iframes com classe metaframe
        $('iframe.metaframe').each((i, iframe) => {
          const linkVideo = $(iframe).attr('src');
          
          if (linkVideo && linkVideo.includes('blogger.com')) {
            // Pega o ID da div pai (option-1, option-2...)
            const idOpcao = $(iframe).parent().attr('id') || '';
            let tipoAudio = '';
            
            if (idOpcao) {
              // Procura o botão correspondente
              const botaoTabs = $(`ul.idTabs a[href="#${idOpcao}"]`);
              if (botaoTabs.length) {
                tipoAudio = botaoTabs.text().trim();
              }
            }
            
            if (!tipoAudio) tipoAudio = 'Opção Alternativa';
            
            players.push({
              title: `▶️ Player ${tipoAudio}`,
              link: linkVideo
            });
          }
        });
        
        return new Response(JSON.stringify(players), {
          headers: { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*' 
          }
        });
        
      } catch (error) {
        return new Response(JSON.stringify({ erro: 'Erro nos players: ' + error.message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // ========== ROTA PRINCIPAL (PÁGINA INICIAL) ==========
    // GET / - Serve o index.html
    if (path === '/' || path === '/index.html') {
      try {
        const html = await fetchStaticAsset('index.html');
        return new Response(html, {
          headers: { 'Content-Type': 'text/html' }
        });
      } catch (error) {
        return new Response('Página não encontrada', { status: 404 });
      }
    }

    // ========== ARQUIVOS ESTÁTICOS ==========
    // GET /script.js, /style.css, etc.
    try {
      const assetPath = path.startsWith('/') ? path.substring(1) : path;
      const asset = await fetchStaticAsset(assetPath);
      
      // Define o tipo de conteúdo baseado na extensão
      let contentType = 'text/plain';
      if (assetPath.endsWith('.js')) contentType = 'application/javascript';
      if (assetPath.endsWith('.css')) contentType = 'text/css';
      if (assetPath.endsWith('.html')) contentType = 'text/html';
      if (assetPath.endsWith('.png')) contentType = 'image/png';
      if (assetPath.endsWith('.jpg') || assetPath.endsWith('.jpeg')) contentType = 'image/jpeg';
      
      return new Response(asset, {
        headers: { 'Content-Type': contentType }
      });
    } catch (error) {
      return new Response('Arquivo não encontrado', { status: 404 });
    }
  }
};

// ========== FUNÇÃO PARA LER ARQUIVOS ESTÁTICOS ==========
// Esta função simula a leitura de arquivos da pasta public
async function fetchStaticAsset(path) {
  // No Cloudflare Workers, você precisa importar os arquivos diretamente
  // Vamos usar um mapa de arquivos
  const assets = {
    'index.html': `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Meu Anime App</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #1a1a2e, #16213e, #0f3460);
            color: white;
            min-height: 100vh;
            padding: 20px;
        }
        .container { max-width: 1200px; margin: 0 auto; }
        h1 { 
            text-align: center; 
            font-size: 2.5em; 
            margin-bottom: 30px;
            background: linear-gradient(45deg, #f7971e, #ffd200);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .search-box {
            display: flex;
            gap: 10px;
            margin-bottom: 30px;
            justify-content: center;
        }
        .search-box input {
            padding: 12px 20px;
            width: 60%;
            border: none;
            border-radius: 25px;
            font-size: 16px;
            background: rgba(255,255,255,0.1);
            color: white;
            outline: none;
            backdrop-filter: blur(10px);
        }
        .search-box input::placeholder { color: rgba(255,255,255,0.6); }
        .search-box button {
            padding: 12px 30px;
            border: none;
            border-radius: 25px;
            background: linear-gradient(45deg, #f7971e, #ffd200);
            color: #1a1a2e;
            font-weight: bold;
            cursor: pointer;
            transition: transform 0.2s;
        }
        .search-box button:hover { transform: scale(1.05); }
        
        .anime-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .anime-card {
            background: rgba(255,255,255,0.05);
            border-radius: 15px;
            overflow: hidden;
            cursor: pointer;
            transition: transform 0.3s, box-shadow 0.3s;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.1);
        }
        .anime-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        }
        .anime-card img {
            width: 100%;
            height: 280px;
            object-fit: cover;
        }
        .anime-card .info {
            padding: 15px;
        }
        .anime-card .info h3 {
            font-size: 14px;
            margin-bottom: 5px;
            color: #fff;
        }
        .anime-card .info .rating {
            color: #ffd200;
            font-size: 12px;
        }
        
        .episodios-container {
            background: rgba(255,255,255,0.05);
            border-radius: 15px;
            padding: 20px;
            margin-bottom: 30px;
            backdrop-filter: blur(10px);
        }
        .header-temporada {
            font-size: 20px;
            font-weight: bold;
            padding: 10px 0;
            color: #ffd200;
            border-bottom: 1px solid rgba(255,255,255,0.1);
            margin-bottom: 10px;
        }
        .item-episodio {
            padding: 8px 15px;
            cursor: pointer;
            border-radius: 8px;
            transition: background 0.2s;
            color: rgba(255,255,255,0.8);
        }
        .item-episodio:hover {
            background: rgba(255,255,255,0.1);
            color: #fff;
        }
        
        .players-container {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin-bottom: 20px;
        }
        .players-container button {
            padding: 10px 20px;
            border: none;
            border-radius: 25px;
            background: linear-gradient(45deg, #e74c3c, #f39c12);
            color: white;
            font-weight: bold;
            cursor: pointer;
            transition: transform 0.2s;
        }
        .players-container button:hover { transform: scale(1.05); }
        
        .video-container {
            background: rgba(0,0,0,0.5);
            border-radius: 15px;
            overflow: hidden;
            aspect-ratio: 16/9;
        }
        .video-container iframe {
            width: 100%;
            height: 100%;
            border: none;
        }
        
        .loading {
            text-align: center;
            padding: 50px;
            color: rgba(255,255,255,0.6);
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🎌 Anime App</h1>
        
        <div class="search-box">
            <input type="text" id="searchInput" placeholder="Digite o nome do anime...">
            <button onclick="buscarAnimes()">🔍 Buscar</button>
        </div>
        
        <div id="resultados"></div>
    </div>
    
    <script src="script.js"></script>
</body>
</html>`,
    'script.js': `
// Função para buscar animes
async function buscarAnimes() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) {
        alert('Digite o nome de um anime!');
        return;
    }
    
    const container = document.getElementById('resultados');
    container.innerHTML = '<div class="loading">⏳ Carregando animes...</div>';
    
    try {
        const response = await fetch(\`/api/search/\${encodeURIComponent(query)}\`);
        const animes = await response.json();
        
        container.innerHTML = '';
        
        if (animes.length === 0) {
            container.innerHTML = '<div class="loading">😕 Nenhum anime encontrado</div>';
            return;
        }
        
        // Cria grid de animes
        const grid = document.createElement('div');
        grid.className = 'anime-grid';
        
        animes.forEach(anime => {
            const card = document.createElement('div');
            card.className = 'anime-card';
            card.innerHTML = \`
                <img src="\${anime.image}" alt="\${anime.title}" onerror="this.src='https://via.placeholder.com/200x280/1a1a2e/ffd200?text=No+Image'">
                <div class="info">
                    <h3>\${anime.title}</h3>
                    <div class="rating">⭐ \${anime.rating}</div>
                </div>
            \`;
            card.onclick = () => buscarEpisodios(anime.link);
            grid.appendChild(card);
        });
        
        container.appendChild(grid);
        
    } catch (error) {
        container.innerHTML = \`<div class="loading">❌ Erro: \${error.message}</div>\`;
    }
}

// Função para buscar episódios
async function buscarEpisodios(animeUrl) {
    const container = document.getElementById('resultados');
    container.innerHTML = '<div class="loading">⏳ Carregando episódios...</div>';
    
    try {
        const response = await fetch(\`/api/episodes/\${encodeURIComponent(animeUrl)}\`);
        const episodios = await response.json();
        
        const episodiosContainer = document.createElement('div');
        episodiosContainer.className = 'episodios-container';
        
        let currentTemporada = '';
        episodios.forEach(item => {
            if (item.isHeader) {
                const header = document.createElement('div');
                header.className = 'header-temporada';
                header.textContent = item.title;
                episodiosContainer.appendChild(header);
            } else {
                const ep = document.createElement('div');
                ep.className = 'item-episodio';
                ep.textContent = item.title;
                ep.onclick = () => buscarPlayers(item.link);
                episodiosContainer.appendChild(ep);
            }
        });
        
        // Botão para voltar
        const voltarBtn = document.createElement('button');
        voltarBtn.textContent = '← Voltar';
        voltarBtn.style.cssText = 'padding: 10px 20px; border: none; border-radius: 25px; background: rgba(255,255,255,0.1); color: white; cursor: pointer; margin-top: 20px;';
        voltarBtn.onclick = () => buscarAnimes();
        episodiosContainer.appendChild(voltarBtn);
        
        container.innerHTML = '';
        container.appendChild(episodiosContainer);
        
    } catch (error) {
        container.innerHTML = \`<div class="loading">❌ Erro: \${error.message}</div>\`;
    }
}

// Função para buscar players de vídeo
async function buscarPlayers(episodeUrl) {
    const container = document.getElementById('resultados');
    container.innerHTML = '<div class="loading">⏳ Carregando players...</div>';
    
    try {
        const response = await fetch(\`/api/players/\${encodeURIComponent(episodeUrl)}\`);
        const players = await response.json();
        
        const playerContainer = document.createElement('div');
        
        // Botões dos players
        const botoesDiv = document.createElement('div');
        botoesDiv.className = 'players-container';
        
        players.forEach(player => {
            const btn = document.createElement('button');
            btn.textContent = player.title;
            btn.onclick = () => {
                const iframeContainer = document.querySelector('.video-container');
                if (iframeContainer) {
                    iframeContainer.innerHTML = \`<iframe src="\${player.link}" allowfullscreen></iframe>\`;
                }
            };
            botoesDiv.appendChild(btn);
        });
        playerContainer.appendChild(botoesDiv);
        
        // Iframe do vídeo
        const videoDiv = document.createElement('div');
        videoDiv.className = 'video-container';
        if (players.length > 0) {
            videoDiv.innerHTML = \`<iframe src="\${players[0].link}" allowfullscreen></iframe>\`;
        }
        playerContainer.appendChild(videoDiv);
        
        // Botão voltar
        const voltarBtn = document.createElement('button');
        voltarBtn.textContent = '← Voltar aos episódios';
        voltarBtn.style.cssText = 'padding: 10px 20px; border: none; border-radius: 25px; background: rgba(255,255,255,0.1); color: white; cursor: pointer; margin-top: 20px;';
        voltarBtn.onclick = () => {
            // Recupera a URL do anime dos episódios (armazenar em variável global)
            if (window.lastAnimeUrl) {
                buscarEpisodios(window.lastAnimeUrl);
            }
        };
        playerContainer.appendChild(voltarBtn);
        
        container.innerHTML = '';
        container.appendChild(playerContainer);
        
    } catch (error) {
        container.innerHTML = \`<div class="loading">❌ Erro: \${error.message}</div>\`;
    }
}

// Permitir Enter na busca
document.getElementById('searchInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') buscarAnimes();
});

// Armazenar URL do anime para voltar
window.lastAnimeUrl = '';
const originalBuscarEpisodios = buscarEpisodios;
buscarEpisodios = function(animeUrl) {
    window.lastAnimeUrl = animeUrl;
    originalBuscarEpisodios(animeUrl);
};
`
  };
  
  if (assets[path]) {
    return assets[path];
  }
  throw new Error('Arquivo não encontrado: ' + path);
}
