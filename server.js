const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio'); // É o jsoup do Node.js
const app = express();
const PORT = 3000;

// Serve os arquivos da pasta public
app.use(express.static('public'));

// ROTA DE PESQUISA (igual ao seu primeiro bloco)
app.get('/api/search/:query', async (req, res) => {
    try {
        const query = req.params.query;
        const url = `https://animesonlinecc.to/search/${query}`;
        
        // Faz a requisição (igual ao REQ.startRequestNetwork)
        const { data } = await axios.get(url);
        const $ = cheerio.load(data);
        
        // Seleciona todos os artigos (igual ao doc.select("article.item"))
        const animes = [];
        $('article.item').each((i, element) => {
            const titulo = $(element).find('div.data h3 a').text() || 'Sem título';
            const link = $(element).find('div.data h3 a').attr('href') || '';
            const imagem = $(element).find('div.poster img').attr('src') || '';
            const nota = $(element).find('div.rating').text().trim() || 'N/A';
            
            animes.push({ titulo, link, imagem, nota });
        });
        
        res.json(animes); // Retorna pro frontend igual seu listview
        
    } catch (error) {
        res.status(500).json({ erro: 'Deu ruim na busca' });
    }
});

// ROTA DE EPISÓDIOS (igual ao seu segundo bloco)
app.get('/api/episodes/:url', async (req, res) => {
    try {
        const animeUrl = decodeURIComponent(req.params.url);
        const { data } = await axios.get(animeUrl);
        const $ = cheerio.load(data);
        
        const episodios = [];
        
        // Pega cada bloco de temporada (igual div.se-c)
        $('div.se-c').each((i, bloco) => {
            const nomeTemporada = $(bloco).find('span.title').text().trim();
            
            if (nomeTemporada) {
                // Adiciona o cabeçalho da temporada
                episodios.push({
                    isHeader: true,
                    titulo: `🎬 ${nomeTemporada}`,
                    link: '',
                    imagem: ''
                });
            }
            
            // Pega os episódios dessa temporada (igual ul.episodios li)
            $(bloco).find('ul.episodios li').each((j, ep) => {
                const titulo = $(ep).find('div.episodiotitle a').text() || 'Sem título';
                const link = $(ep).find('div.episodiotitle a').attr('href') || '';
                const imagem = $(ep).find('div.imagen img').attr('src') || '';
                
                episodios.push({
                    isHeader: false,
                    titulo: `    🔹 ${titulo}`,
                    link: link,
                    imagem: imagem
                });
            });
        });
        
        res.json(episodios);
        
    } catch (error) {
        res.status(500).json({ erro: 'Deu ruim nos episódios' });
    }
});

// ROTA DOS PLAYERS (igual ao seu terceiro bloco)
app.get('/api/players/:episodeUrl', async (req, res) => {
    try {
        const episodeUrl = decodeURIComponent(req.params.episodeUrl);
        const { data } = await axios.get(episodeUrl);
        const $ = cheerio.load(data);
        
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
                    titulo: `▶️ Player ${tipoAudio}`,
                    link: linkVideo
                });
            }
        });
        
        res.json(players);
        
    } catch (error) {
        res.status(500).json({ erro: 'Deu ruim nos players' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});
