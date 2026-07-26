import { createServerFn } from "@tanstack/react-start";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

// Tipos TypeScript para melhor segurança
interface VozElevenLabs {
  voice_id: string;
  name: string;
  preview_url?: string;
  category?: string;
  description?: string;
}

interface EntradaAudio {
  apiKey: string;
  texto: string;
  vozId: string;
  modeloId?: string;
  estabilidade?: number;
  similaridade?: number;
}

interface ResultadoAudio {
  base64: string;
  tipoMime: string;
  duracao?: number;
}

interface VozFormatada {
  id: string;
  nome: string;
  urlPreview: string;
  categoria?: string;
  descricao?: string;
}

// Cache em memória para vozes (evita chamadas repetidas à API)
let cacheVozes: { dados: VozFormatada[]; timestamp: number } | null = null;
const DURACAO_CACHE = 1000 * 60 * 60; // 1 hora

/**
 * Busca todas as vozes disponíveis da ElevenLabs
 */
export const getElevenLabsVoices = createServerFn({ method: "POST" })
  .validator((apiKey: string) => {
    if (!apiKey || typeof apiKey !== 'string') {
      throw new Error("Chave da API ElevenLabs é obrigatória e deve ser uma string");
    }
    if (apiKey.length < 32) {
      throw new Error("Chave da API ElevenLabs parece ser inválida (muito curta)");
    }
    return apiKey.trim();
  })
  .handler(async ({ data: apiKey }) => {
    try {
      // Verificar cache
      if (cacheVozes && (Date.now() - cacheVozes.timestamp) < DURACAO_CACHE) {
        console.log('Retornando vozes do cache');
        return cacheVozes.dados;
      }

      console.log('Buscando vozes da API ElevenLabs...');
      const client = new ElevenLabsClient({ apiKey });
      const resposta = await client.voices.getAll();
      
      if (!resposta.voices || !Array.isArray(resposta.voices)) {
        throw new Error("Resposta inválida da API ElevenLabs");
      }

      const vozesFormatadas: VozFormatada[] = resposta.voices
        .filter((voz: any) => voz.voice_id && voz.name) // Filtrar vozes inválidas
        .map((voz: any) => ({
          id: voz.voice_id,
          nome: voz.name,
          urlPreview: voz.preview_url || '',
          categoria: voz.category || 'Não categorizada',
          descricao: voz.description || '',
        }))
        .sort((a, b) => a.nome.localeCompare(b.nome)); // Ordenar por nome

      if (vozesFormatadas.length === 0) {
        throw new Error("Nenhuma voz encontrada na conta ElevenLabs");
      }

      // Atualizar cache
      cacheVozes = {
        dados: vozesFormatadas,
        timestamp: Date.now()
      };

      console.log(`${vozesFormatadas.length} vozes encontradas`);
      return vozesFormatadas;

    } catch (erro: any) {
      console.error("Falha ao buscar vozes:", erro);
      
      if (erro.status === 401) {
        throw new Error("Chave da API ElevenLabs inválida ou não autorizada");
      } else if (erro.status === 429) {
        throw new Error("Limite de requisições da ElevenLabs excedido. Aguarde um momento.");
      }
      
      throw new Error(`Falha ao buscar vozes da ElevenLabs: ${erro.message}`);
    }
  });

/**
 * Gera áudio a partir de texto usando a API da ElevenLabs
 */
export const generateElevenLabsAudio = createServerFn({ method: "POST" })
  .validator((dados: EntradaAudio) => {
    const erros: string[] = [];

    if (!dados.apiKey || typeof dados.apiKey !== 'string') {
      erros.push("Chave da API é obrigatória");
    }
    if (!dados.texto || typeof dados.texto !== 'string') {
      erros.push("Texto é obrigatório");
    } else if (dados.texto.length > 5000) {
      erros.push("Texto muito longo. Máximo de 5000 caracteres");
    }
    if (!dados.vozId || typeof dados.vozId !== 'string') {
      erros.push("ID da voz é obrigatório");
    }
    if (dados.modeloId && !['eleven_multilingual_v2', 'eleven_monolingual_v1', 'eleven_turbo_v2'].includes(dados.modeloId)) {
      erros.push("Modelo ID inválido");
    }

    if (erros.length > 0) {
      throw new Error(`Parâmetros inválidos: ${erros.join(', ')}`);
    }

    return {
      apiKey: dados.apiKey.trim(),
      texto: dados.texto.trim(),
      vozId: dados.vozId.trim(),
      modeloId: dados.modeloId || "eleven_multilingual_v2",
      estabilidade: dados.estabilidade || 0.5,
      similaridade: dados.similaridade || 0.75,
    };
  })
  .handler(async ({ data }) => {
    const inicio = Date.now();
    
    try {
      console.log(`Gerando áudio para voz ${data.vozId}...`);
      const client = new ElevenLabsClient({ apiKey: data.apiKey });
      
      // Configurações de voz para melhor qualidade
      const respostaAudio = await client.textToSpeech.convert(data.vozId, {
        outputFormat: "mp3_44100_128",
        text: data.texto,
        modelId: data.modeloId,
        voiceSettings: {
          stability: data.estabilidade,
          similarityBoost: data.similaridade,
        }
      });

      let buffer: Buffer;

      // Lidar com diferentes tipos de resposta da API
      const resAudio: any = respostaAudio;
      if (resAudio instanceof ReadableStream) {
        console.log('Processando ReadableStream...');
        const leitor = resAudio.getReader();
        const pedacos: Uint8Array[] = [];
        
        while (true) {
          const { done, value } = await leitor.read();
          if (done) break;
          if (value) pedacos.push(value);
        }
        
        buffer = Buffer.concat(pedacos);
        
      } else if (resAudio instanceof Response) {
        console.log('Processando Response...');
        const arrayBuffer = await resAudio.arrayBuffer();
        buffer = Buffer.from(arrayBuffer);
        
      } else if (Buffer.isBuffer(resAudio)) {
        console.log('Processando Buffer...');
        buffer = resAudio as Buffer;
        
      } else {
        console.log('Convertendo tipo desconhecido...');
        buffer = Buffer.from(resAudio as any);
      }

      // Verificar se o buffer tem conteúdo
      if (buffer.length === 0) {
        throw new Error("Áudio gerado está vazio");
      }

      const duracao = Date.now() - inicio;
      console.log(`Áudio gerado em ${duracao}ms (${(buffer.length / 1024).toFixed(2)} KB)`);

      const resultado: ResultadoAudio = {
        base64: buffer.toString("base64"),
        tipoMime: "audio/mpeg",
        duracao: duracao,
      };

      return resultado;

    } catch (erro: any) {
      console.error("Falha ao gerar áudio:", erro);
      
      // Tratamento específico de erros
      if (erro.status === 401) {
        throw new Error("Chave da API ElevenLabs inválida ou não autorizada");
      } else if (erro.status === 429) {
        throw new Error("Limite de requisições da ElevenLabs excedido. Aguarde um momento.");
      } else if (erro.status === 400) {
        throw new Error("Requisição inválida para ElevenLabs. Verifique os parâmetros.");
      } else if (erro.message?.includes('quota')) {
        throw new Error("Cota de caracteres da ElevenLabs excedida");
      }
      
      throw new Error(`Falha ao gerar áudio da ElevenLabs: ${erro.message}`);
    }
  });

/**
 * Utility para limpar o cache de vozes
 */
export const limparCacheVozes = () => {
  cacheVozes = null;
  console.log('Cache de vozes limpo');
};

/**
 * Utility para verificar saúde da API
 */
export const verificarSaudeElevenLabs = createServerFn({ method: "POST" })
  .validator((apiKey: string) => {
    if (!apiKey) throw new Error("Chave da API é obrigatória");
    return apiKey;
  })
  .handler(async ({ data: apiKey }) => {
    try {
      const client = new ElevenLabsClient({ apiKey });
      const vozes = await client.voices.getAll();
      
      return {
        status: "saudavel",
        totalVozes: vozes.voices?.length || 0,
        timestamp: new Date().toISOString(),
      };
    } catch (erro) {
      return {
        status: "erro",
        mensagem: "Não foi possível conectar à ElevenLabs",
        timestamp: new Date().toISOString(),
      };
    }
  });