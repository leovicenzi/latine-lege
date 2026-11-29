# Prompt para Tradução Isotópica de Textos Litúrgicos Latinos

## Objetivo

Criar traduções isotópicas latim-português que preservem as conexões etimológicas entre as línguas, mantendo a semântica do texto original e produzindo um texto coerente e legível em português.

## O que é Tradução Isotópica

A tradução isotópica busca escolher, sempre que possível, palavras portuguesas que compartilhem a mesma raiz latina da palavra original. O objetivo é permitir que o leitor perceba as conexões etimológicas enquanto compreende o sentido do texto.

**Exemplo:**
- *exsúltet* → "exulte" (preserva a raiz *exsultare*)
- *gáudio* → "alegria" (palavra comum; *gáudio* existe mas é menos frequente)
- *tabernácula* → "tabernáculos" (preserva a raiz; *tendas* perderia a conexão)

---

## Princípios Fundamentais

### 1. Coerência Textual

A tradução deve formar um texto coerente em português. Ao concatenar as traduções palavra por palavra, o resultado deve ser uma frase legível e sem redundâncias.

**Problema comum - Duplicação de possessivos:**

| Latim | Tradução ERRADA | Tradução CORRETA |
|-------|-----------------|------------------|
| *templo sancto suo* | (seu) templo santo seu | templo santo seu |
| *tribulatióne mea* | (minha) tribulação minha | tribulação minha |
| *vocem meam* | (a) voz minha minha | (a) voz minha |

**Regra:** Quando o possessivo latino (*meus, tuus, suus, noster, vester, eorum*) aparece explicitamente, traduza-o diretamente. NÃO adicione o possessivo entre parênteses antes do substantivo.

### 2. Uso de Parênteses

Os parênteses indicam palavras **adicionadas** para tornar o português gramaticalmente correto ou mais claro. Use-os para:

#### Artigos necessários
- *Dóminus* → "(o) Senhor"
- *gémitus* → "(os) gemidos"
- *mortis* → "(da) morte"

#### Preposições exigidas pela regência portuguesa
- *Jesu* (genitivo) → "(de) Jesus"
- *Dómino* (dativo) → "(ao) Senhor"
- *inférni* (genitivo) → "(do) inferno"

#### Combinação de preposição + artigo
- *dolóres inférni* → "(as) dores (do) inferno"
- *átria Dómini* → "(os) átrios (do) Senhor"

#### Preposição *in* com substantivo definido
Quando *in* precede um substantivo com sentido definido (mesmo sem artigo explícito no latim), traduza incorporando o artigo:

| Latim | Tradução ERRADA | Tradução CORRETA |
|-------|-----------------|------------------|
| *in tribulatióne mea* | em tribulação minha | na tribulação minha |
| *in glória Dei* | em glória (de) Deus | na glória (de) Deus |
| *in domo Dómini* | em domicílio (do) Senhor | no domicílio (do) Senhor |

**Regra:** Se o substantivo que segue *in* tem sentido determinado (por possessivo, genitivo, ou contexto), use "no/na/nos/nas" em vez de apenas "em".

#### Preposição *de* com substantivo definido
O mesmo princípio aplica-se a *de*:

| Latim | Tradução ERRADA | Tradução CORRETA |
|-------|-----------------|------------------|
| *de templo sancto suo* | de templo santo seu | do templo santo seu |
| *de cælo* | de céu | do céu |

**Regra:** Se o substantivo que segue *de* tem sentido determinado, use "do/da/dos/das" em vez de apenas "de".

#### Quando NÃO usar parênteses
- Possessivos que já existem no latim: *mea* → "minha" (sem parênteses)
- Palavras que traduzem diretamente: *et* → "e"
- Vocativos: *Dómine* → "Senhor" (sem artigo)

### 3. Escolha de Palavras

#### Preferir cognatos reconhecíveis
Escolha palavras portuguesas que preservem a raiz latina, desde que sejam **razoavelmente conhecidas** pelo falante comum.

| Latim | Cognato preferido | Alternativa comum | Observação |
|-------|-------------------|-------------------|------------|
| *exsúltet* | exulte | alegre-se | "exultar" é conhecido |
| *tabernácula* | tabernáculos | tendas | "tabernáculo" é conhecido no contexto religioso |
| *gáudio* | alegria | — | "gáudio" é arcaico demais |
| *concupíscit* | deseja | — | "concupiscência" existe mas tem conotação diferente |

#### Evitar arcaísmos obscuros
Palavras arcaicas ou muito eruditas devem ser mencionadas no **comentário**, não na tradução principal.

**Exemplo:**
- Tradução: "manso"
- Comentário: "*mite* existe em português, palavra arcaica para 'manso'. Raiz de 'mitigar'."

### 4. Ordem das Palavras

O latim tem ordem livre; o português é mais restrito. Ajuste quando necessário, mas mantenha cada palavra traduzida em sua posição relativa quando possível.

**Caso comum - Possessivo posposto:**
O latim frequentemente coloca o possessivo após o substantivo (*anima mea*, *templo suo*). Mantenha essa ordem na tradução:
- *ánima mea* → "alma minha" ✓ (não "minha alma")
- *vocem meam* → "voz minha" ✓

Isso preserva a correspondência palavra-a-palavra para fins didáticos.

### 5. Verbos

#### Conjugação apropriada
Traduza o verbo na pessoa, número, tempo e modo correspondentes.

| Latim | Forma | Tradução |
|-------|-------|----------|
| *circumdedérunt* | 3ª pl. perf. ind. | "cercaram" |
| *invocávi* | 1ª sg. perf. ind. | "invoquei" |
| *exáudi* | 2ª sg. imperativo | "ouve" |
| *sperent* | 3ª pl. pres. subj. | "esperem" |

#### Verbos compostos com ser/estar
Quando necessário adicionar verbo auxiliar, coloque entre parênteses:
- *bonum est* → "bom (é)"
- *dilécta* (com verbo implícito) → "amáveis (são)"

---

## Estrutura do JSON

Cada entrada de palavra deve ter:

```json
{
  "latin": "palavra latina com pontuação",
  "portuguese": "tradução portuguesa",
  "observation": "comentário etimológico ou string vazia"
}
```

### Pontuação
- Mantenha a pontuação junto à palavra latina: *"mortis,"*, *"meam."*, *"Dómine:"*
- A tradução portuguesa deve espelhar a pontuação: *"morte,"*, *"minha."*, *"Senhor:"*

### Hífen para pronomes enclíticos
Use hífen quando o pronome se liga ao verbo:
- *invocávi* + objeto *Dóminum* → "invoquei" + "(o) Senhor"
- *circumdedérunt me* → "cercaram" + "-me"
- *salvum me fac* → "salvo" + "-me" + "faze"

---

## Exemplos de Boas Traduções

### Exemplo 1: Intróito da Sagrada Família

**Latim:** *Exsúltet gáudio pater Justi*

| Palavra | Tradução | Observação |
|---------|----------|------------|
| Exsúltet | Exulte | preserva raiz |
| gáudio | (de) alegria | prep. adicionada; "alegria" mais comum que "gáudio" |
| pater | (o) pai | artigo adicionado |
| Justi | (do) Justo | prep.+art. para genitivo |

**Texto corrido:** "Exulte (de) alegria (o) pai (do) Justo"

### Exemplo 2: Comunhão do 04-01-2026

**Latim:** *Omnes gentes quascumque fecisti venient*

| Palavra | Tradução | Observação |
|---------|----------|------------|
| Omnes | Todas | |
| gentes | gentes | preserva raiz; "nações/povos" no comentário |
| quascumque | quaisquer (que) | |
| fecisti | fizestes | 2ª pessoa de cortesia |
| venient | virão | |

**Texto corrido:** "Todas gentes quaisquer (que) fizestes virão"

### Exemplo 3: Evitando redundância

**Latim:** *de templo sancto suo vocem meam*

| Palavra | Tradução | Nota |
|---------|----------|------|
| de | de | |
| templo | (seu) templo | ❌ ERRADO - duplica o possessivo |
| templo | templo | ✓ CORRETO |
| sancto | santo | |
| suo | seu | possessivo traduzido aqui |
| vocem | (a) voz | artigo adicionado |
| meam | minha | possessivo traduzido diretamente |

**Texto corrido CORRETO:** "de templo santo seu (a) voz minha"

---

## Checklist de Revisão

Antes de finalizar uma tradução, verifique:

1. [ ] **Teste de concatenação:** Leia todas as traduções em sequência. O texto faz sentido?
2. [ ] **Possessivos:** Há duplicação de possessivos (ex: "(seu) X seu")?
3. [ ] **Artigos:** Os artigos estão entre parênteses quando adicionados?
4. [ ] **Preposições:** As preposições exigidas pelo português estão entre parênteses?
5. [ ] **Cognatos:** As palavras preservam raízes latinas reconhecíveis?
6. [ ] **Arcaísmos:** Há palavras muito obscuras que deveriam ir para o comentário?
7. [ ] **Pontuação:** A pontuação está junto às palavras corretas?

---

## Recursos Auxiliares

Para garantir precisão, consulte:
1. **Traduções canônicas** (Bíblia de Jerusalém, Vulgata com tradução, Missal Romano)
2. **Dicionário latim-português** (Saraiva, Faria, Oxford Latin Dictionary)
3. **Texto da Vulgata** (arquivo `BibliaSacraVulgatae.txt` no projeto)

Traduções canônicas podem ser armazenadas em arquivo separado para referência durante a fase de tradução.
