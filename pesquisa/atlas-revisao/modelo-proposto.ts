/* PROPOSTA HISTÓRICA DE DOMÍNIO — não carregada pela aplicação, sem migração automática.
 * O trabalho ativo passou ao Haskell em core/; ver docs/ETIMOLOGIA-CORE-GN-1-1.md.
 * Tipos não certificam fatos: exigem validação editorial e de referências.
 * Não existe birthYear em Lexeme, nem coordenada obrigatória em palavra.
 */
export type Id<K extends string> = string & { readonly entity: K };
export type NonEmpty<T> = readonly [T, ...T[]];
export type ISODateTime = string; // Validar formato em tempo de execução.

export interface HistoricalYear {
  era: 'BCE' | 'CE';
  value: number; // Inteiro positivo; não há ano histórico zero.
}

export type TemporalExpression =
  | { kind: 'unknown'; reason: string }
  | { kind: 'year'; year: HistoricalYear; qualifier: 'as_stated' | 'circa' }
  | { kind: 'calendar_date'; year: HistoricalYear; month: number; day: number;
      calendar: 'Julian' | 'Gregorian' | 'unresolved' }
  | { kind: 'century'; century: number; era: 'BCE' | 'CE';
      part: 'unspecified' | 'early' | 'middle' | 'late' }
  | { kind: 'interval'; from: HistoricalYear; to: HistoricalYear;
      interpretation: 'uncertainty_bounds' | 'duration'; boundsNote: string }
  | { kind: 'before' | 'after' | 'not_later_than' | 'not_earlier_than';
      boundary: HistoricalYear }
  | { kind: 'relative'; anchorDatingId: Id<'dating'>; relation: 'before' | 'after' }
  | { kind: 'unresolved_source_expression'; verbatim: string; reason: string };
// "Início do XII" não vira 1120. "c. 1050" não ganha margem ±25 inventada.

export interface Source {
  id: Id<'source'>;
  title: string;
  kind: 'historical_document' | 'critical_edition' | 'dictionary'
      | 'scholarly_study' | 'catalogue' | 'digital_transcription';
  url?: string;
  citedSources: readonly Id<'source'>[]; // Citada não significa consultada.
}
export interface Consultation {
  id: Id<'consultation'>;
  sourceId: Id<'source'>;
  retrievedAt: ISODateTime | null;
  readAt: ISODateTime | null;
  mode: 'new_download' | 'cache_rereading' | 'local_material';
  use: 'examined_excerpt' | 'metadata_only' | 'obtained_unused' | 'access_failed';
  receivedSha256: string | null; // Bytes, não selo de verdade.
  examinedLocator: string | null;
  note: string;
}
export interface Evidence {
  id: Id<'evidence'>;
  sourceId: Id<'source'>;
  consultationId: Id<'consultation'>;
  locator: string; // Verbete/seção, página/coluna, fólio/linha, locus etc.
  mode: 'direct_inspection' | 'secondary_report';
  briefExcerpt: string | null;
  ownParaphrase: string;
  uninspectedReferencedObjects: readonly string[];
}
export interface Claim<T> {
  id: Id<'claim'>;
  proposition: T;
  evidenceIds: NonEmpty<Id<'evidence'>>;
  assessment: 'reported_only' | 'supported' | 'contested' | 'unresolved';
  alternatives: readonly Id<'claim'>[];
  review: 'editorial_pending' | 'editorial_reviewed' | 'external_reviewed';
  limitation: string;
}

export interface LanguageVariety {
  id: Id<'variety'>;
  label: string; // Português antigo, galego-português etc., com critério explícito.
  classificationClaimIds: readonly Id<'claim'>[];
  // Não derivar nascimento/território da língua da primeira palavra encontrada.
}
export interface Lexeme {
  id: Id<'lexeme'>;
  varietyId: Id<'variety'>;
  displayLemma: string;
  status: 'attested' | 'reconstructed';
  reconstructionClaimIds: readonly Id<'claim'>[];
  senseIds: readonly Id<'sense'>[];
}
export interface Sense {
  id: Id<'sense'>;
  lexemeId: Id<'lexeme'>;
  definition: string;
  semanticClaimIds: readonly Id<'claim'>[];
}
export interface WrittenForm {
  id: Id<'form'>;
  lexemeId: Id<'lexeme'>;
  spelling: string; // Exata, Unicode preservado; uma grafia por registro.
  representation: 'diplomatic' | 'edition_reading' | 'normalized' | 'reconstructed';
  grammaticalDescription: string | null; // aqua/aquas não são novos lexemas.
  normalizationOf: Id<'form'> | null;
}

export interface Work {
  id: Id<'work'>;
  title: string;
  compositionDatingIds: readonly Id<'dating'>[];
}
export interface TextVersion {
  id: Id<'version'>;
  workId: Id<'work'>;
  label: string;
  kind: 'translation' | 'revision' | 'textual_tradition';
  attributionClaimIds: readonly Id<'claim'>[];
  productionDatingIds: readonly Id<'dating'>[];
}
export interface Witness {
  id: Id<'witness'>;
  kind: 'manuscript' | 'printed_copy' | 'digital_transcription';
  identifier: string; // Cota/catalogação/exemplar; não apenas nome da obra.
  versionId: Id<'version'> | null;
  exemplarOf: Id<'edition'> | null;
  copiedFrom: Id<'witness'> | null; // Null = não estabelecido, não "sem fonte".
  productionDatingIds: readonly Id<'dating'>[];
}
export interface Edition {
  id: Id<'edition'>;
  bibliographicDescription: string;
  publicationDatingIds: readonly Id<'dating'>[];
}
export interface Attestation {
  id: Id<'attestation'>;
  formId: Id<'form'>;
  senseId: Id<'sense'> | null;
  witnessId: Id<'witness'>;
  locus: string;
  briefContext: string;
  readingClaimId: Id<'claim'>;
  // A data do testemunho vem de Witness, não vira data de criação do lexema.
}
export interface AttestationReport {
  id: Id<'attestation_report'>;
  reportedFormId: Id<'form'> | null;
  reportedSenseId: Id<'sense'> | null;
  reportedWorkId: Id<'work'> | null;
  reportedWitnessId: Id<'witness'> | null;
  reportedLocus: string | null;
  reportedDate: TemporalExpression;
  dateRole: 'composition' | 'witness_production' | 'edition_publication' | 'unresolved';
  evidenceId: Id<'evidence'>;
  primaryChecked: boolean;
  limitation: string;
}
// Notícia em dicionário não fabrica um Witness ou uma Attestation primária.

export interface Dating {
  id: Id<'dating'>;
  subjectId: string; // Validar tipo do objeto conforme o papel abaixo.
  role: 'work_composition' | 'version_production' | 'witness_production'
      | 'edition_publication' | 'event_occurrence' | 'linguistic_change_interval';
  value: TemporalExpression;
  claimId: Id<'claim'>;
}
export interface EarliestKnownClaim {
  kind: 'earliest_known_in_scope';
  attestationId: Id<'attestation'> | Id<'attestation_report'>;
  scope: string; // Fontes/corpus/acepção/grafia examinados, não "primeira absoluta".
  researchCutoff: ISODateTime;
  appliesTo: 'lexeme' | 'spelling' | 'sense';
}
export interface LexicalRelation {
  subjectLexemeId: Id<'lexeme'>; // Descendente em inherited_from.
  predicate: 'inherited_from' | 'borrowed_from' | 'derived_from' | 'cognate_with';
  objectLexemeId: Id<'lexeme'>;
  intermediates: { kind: 'specified'; lexemeIds: readonly Id<'lexeme'>[] }
              | { kind: 'not_established_in_this_research' };
  changeDatingIds: readonly Id<'dating'>[]; // Pode ser vazio: relação sem data fixada.
}
export interface FormRelation {
  subjectFormId: Id<'form'>;
  predicate: 'inflection_of' | 'spelling_variant_of' | 'normalized_rendering_of';
  objectFormId: Id<'form'>;
}
export interface TranslationCorrespondence {
  kind: 'translation_correspondence';
  sourceAttestationId: Id<'attestation'>;
  targetAttestationId: Id<'attestation'>;
  // Não é inherited_from. Correspondência semântica não prova parentesco.
}

export interface Place {
  id: Id<'place'>;
  label: string;
  geometry: { kind: 'point'; longitude: number; latitude: number }
          | { kind: 'region'; geojsonReference: string }
          | { kind: 'not_established' };
}
export interface SpatialClaim {
  subjectId: string;
  placeId: Id<'place'>;
  role: 'document_produced_at' | 'work_composed_at' | 'edition_printed_at'
      | 'document_preserved_at' | 'reported_language_use_at' | 'event_location';
  datingIds: readonly Id<'dating'>[];
  precision: 'specified_site' | 'approximate_area' | 'unresolved';
  // Instanciar somente dentro de Claim<SpatialClaim>, com evidência própria.
}
export interface HistoricalEvent {
  id: Id<'event'>;
  label: string;
  kind: 'biographical' | 'textual_production' | 'reception' | 'sociolinguistic';
  datingIds: readonly Id<'dating'>[];
  relevanceClaimIds: readonly Id<'claim'>[];
  // Sem vínculo documentado com a pergunta/família, não entra na cena lexical.
}
export interface ResearchGap {
  id: Id<'gap'>;
  subjectId: string;
  missing: 'attestation' | 'witness_identity' | 'date_role' | 'dating'
         | 'location' | 'relation_evidence' | 'language_classification';
  reason: string;
  nextAction: string;
}
export interface ModernComparison {
  lexemeId: Id<'lexeme'>;
  formIds: readonly Id<'form'>[];
  evidenceIds: NonEmpty<Id<'evidence'>>;
  // Sem year: consulta atual fica em Consultation, fora do dial histórico.
}
