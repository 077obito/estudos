// Pesquisar animes
async function buscarAnimes() {
    const query = document.getElementById('searchInput').value;
    const response = await fetch(`/api/search/${encodeURIComponent(query)}`);
    const animes = await response.json();
    
    const lista = document.getElementById('listaAnimes');
    lista.innerHTML = '';
    
    animes.forEach(anime => {
        const div = document.createElement('div');
        div.className = 'item-anime';
        div.innerHTML = `
            <img src="${anime.imagem}" alt="${anime.titulo}">
            <h3>${anime.titulo}</h3>
            <span>⭐ ${anime.nota}</span>
        `;
        // Quando clicar, busca os episódios
        div.onclick = () => buscarEpisodios(anime.link);
        lista.appendChild(div);
    });
}

// Buscar episódios
async function buscarEpisodios(animeUrl) {
    const response = await fetch(`/api/episodes/${encodeURIComponent(animeUrl)}`);
    const episodios = await response.json();
    
    const lista = document.getElementById('listaEpisodios');
    lista.innerHTML = '';
    
    episodios.forEach(item => {
        const div = document.createElement('div');
        if (item.isHeader) {
            div.className = 'header-temporada';
            div.textContent = item.titulo;
        } else {
            div.className = 'item-episodio';
            div.textContent = item.titulo;
            div.onclick = () => buscarPlayers(item.link);
        }
        lista.appendChild(div);
    });
}

// Buscar players de vídeo
async function buscarPlayers(episodeUrl) {
    const response = await fetch(`/api/players/${encodeURIComponent(episodeUrl)}`);
    const players = await response.json();
    
    const divPlayers = document.getElementById('players');
    divPlayers.innerHTML = '';
    
    players.forEach(player => {
        const btn = document.createElement('button');
        btn.textContent = player.titulo;
        btn.onclick = () => {
            // Abre no iframe igual seu webview
            document.getElementById('playerIframe').src = player.link;
        };
        divPlayers.appendChild(btn);
    });
}
