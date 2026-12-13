# Core interchange schema v1

The curated project input is `../documental/etymology/genesis-1-1.json`, with its consultation audit alongside it. `data/etymology/...` remains a public distribution URL only: exact copies are rebuilt by the root `resources` or `sync` command. This physical separation does not change schema v1, embedded historical paths, hashes, examination states or timestamps. A documentary directory can contain curated editorial claims; it does not confer primary-source status.

All objects reject unknown keys. All listed fields are required (nullable fields must be explicitly null). IDs are nonempty ASCII `[A-Za-z][A-Za-z0-9_.:-]*`, unique within each typed entity list. References are typed, not fuzzy matches. Text is preserved exactly, without normalization. Evidence lists marked `Evidence+` must be nonempty. Public excerpts are limited to 1000 Unicode characters; complete downloaded bodies do not belong here.

Byte interchange uses strict UTF-8 and valid Unicode scalars. Duplicate decoded object keys (also escaped-equivalent keys), BOMs, trailing input and nesting beyond 128 containers are rejected by the shared local parser. Directly constructed record objects are also checked for duplicate keys and the same whole-document nesting limit. All numeric fields are integral; integral decimal/exponent spellings such as `1.0` and `1e0` are accepted exactly, without floating-point conversion. Documentary export sorts object keys and writes ordinary integer notation, preserving array order and every text scalar. It does not rewrite input files. This is not RFC 8785 canonicalization. No additional byte quota or positive-year magnitude limit is imposed; huge positive numeric exponents can exhaust resources, so input handling is not an adversarial-resource sandbox.

The schema-v1 document tree is represented by explicit records/ADTs in `LatineLege.Document`, not retained as JSON payloads. `Document.Codec.parseDocument` is the sole record-shape decoder; `JSON.checkShape` delegates to it. Structural parsing does not check references: only the opaque `Dataset` from validated import authorizes queries. Its read-only access function is not a record selector, so external record update cannot replace the validated document. Likewise, `idText` is ordinary read access, not a record-update route around `mkId`. Required evidence uses `NonEmpty`, nullable fields use `Maybe`, and nominal IDs distinguish entity references. Domain constructors alone do not certify scalar constraints, actual examination or historical truth. The legacy `lookupEntity` adapter supports ID-bearing lists only; dossiers/unknown lists return `Nothing`, rather than matching a missing ID to an empty string.

Root object (all lists required):
```text
{schemaVersion:1,
 snapshot:{id:ID,description:Text,selection:Text,files:[{path:Text,sha256:SHA256}]},
 sources:[{id:ID,title:Text,url:Text,kind:Text,bibliography:Text,limitations:Text}],
 consultations:[{id:ID,source:SourceID,mode:"new_http"|"cache_rereading"|"local_material",status:"used"|"unused"|"failed"|"unsuitable",obtainedAt:ISO8601|null,readState:"examined"|"not_examined"|"unknown",readAt:ISO8601|null,sha256:SHA256|null,locator:Text,notes:Text}],
 evidence:[{id:ID,source:SourceID,consultation:ConsultationID,locator:Text,mode:"direct_reading"|"secondary_report",excerpt:Text,explanation:Text,limitations:Text}],
 works:[{id:ID,title:Text,description:Text}],
 editions:[{id:ID,title:Text,description:Text}],
 witnesses:[{id:ID,kind:"digital_transcription"|"manuscript"|"printed_copy",work:WorkID|null,edition:EditionID|null,description:Text}],
 datings:[{id:ID,target:DatingTarget,expression:Date,evidence:Evidence+,explanation:Text}],
 lexemes:[{id:ID,lemma:Text,language:Text,status:"attested"|"reconstructed",description:Text}],
 forms:[{id:ID,spelling:Text,language:Text,representation:Text,description:Text}],
 occurrences:[{id:ID,form:FormID,witness:WitnessID,locator:Text,surface:Text,context:Text,address:{book:Text,chapter:PositiveInt,verse:PositiveInt,word:PositiveInt}|null,evidence:Evidence+,usage:"running_text"|"quotation"|"lexicographic_mention"}],
 identifications:[{id:ID,occurrence:OccurrenceID,decision:Decision,sense:Text|null,evidence:Evidence+,status:"reported"|"reviewed"|"disputed",explanation:Text}],
 relations:[{id:ID,statement:Statement,evidence:Evidence+,status:"reported"|"reviewed"|"disputed",explanation:Text,limitations:Text}],
 attestationReports:[{id:ID,lexeme:LexemeID,form:FormID|null,locator:Text,reportedDate:Date,dateRole:"work_composition"|"witness_production"|"edition_publication"|"unresolved",evidence:Evidence+,verifiedOccurrence:OccurrenceID|null,description:Text}],
 gaps:[{id:ID,lexeme:LexemeID|null,kind:Text,description:Text,nextAction:Text}],
 dossiers:[{lexeme:LexemeID,genesisWord:1..7,contextMeaning:Text,notes:[{text:Text,evidence:Evidence+,limitations:Text}],relations:[RelationID],reports:[ReportID],gaps:[GapID]}]}
```
`SHA256` is exactly 64 hexadecimal characters. ISO8601 timestamps require timezone (`Z` or numeric offset). A consultation supporting evidence must have status `used` and `readState:"examined"`; source IDs must agree. Examination is declared separately from its timestamp: `readAt:null` is legitimate when the source was examined but the exact time was not recorded. Never substitute the integration/review time for an unknown reading time. A non-null `readAt` requires `readState:"examined"`. Unexamined/unknown reading states cannot support evidence, even if a timestamp was supplied. Actual occurrences must have at least one direct-reading evidence entry. Datings, identifications, relations and reports may rely on explicitly secondary evidence; e.g. catalogue-based publication dating does not imply inspection of the title-page or date the witness. Keep the evidence mode faithful: reading a dictionary is not direct inspection of the manuscript it cites. One identification per occurrence. Candidate IDs must be nonempty and distinct.

Tagged sums (all keys exactly as shown):
```text
DatingTarget = {type:"work_composition",work:WorkID}
 | {type:"witness_production",witness:WitnessID}
 | {type:"edition_publication",edition:EditionID}
Year = {era:"BCE"|"CE",year:PositiveInt}
Date = {type:"unknown",reason:Text}
 | {type:"year",value:Year}
 | {type:"circa",value:Year}
 | {type:"century",century:PositiveInt,era:"BCE"|"CE",part:"unspecified"|"early"|"middle"|"late"}
 | {type:"interval",from:Date,to:Date,meaning:"uncertainty"|"duration"}
 | {type:"before"|"after"|"not_later_than"|"not_earlier_than",value:Date}
 | {type:"unresolved",expression:Text}
Decision = {type:"assigned",lexeme:LexemeID}
 | {type:"candidates",lexemes:[LexemeID,...]}
 | {type:"unresolved",reason:Text}
Statement = {type:"inherited_from"|"borrowed_from"|"derived_from",descendant:LexemeID,ancestor:LexemeID}
 | {type:"cognate_with"|"contrast_with",left:LexemeID,right:LexemeID}
 | {type:"inflection_of",form:FormID,lexeme:LexemeID}
 | {type:"spelling_variant_of",form:FormID,variant:FormID}
```
Reconstructed ancestors use lexemes explicitly marked `reconstructed`, never a fabricated attested occurrence. Date ranges must not run backwards when endpoints are bounded. Dates have no generic ordering. Full centuries and uncertainty intervals can supply conservative bounds; circa, partial centuries, duration intervals and open dates remain imprecise. BCE uses historical numbering without year zero. Witness/work/report query axes remain separate; consultation times never date attestations. Unknown-role reports remain imprecise. Frontiers preserve overlapping ranges rather than selecting arbitrary midpoints.

Minimal valid empty example (illustrative, not research data):
```json
{"schemaVersion":1,"snapshot":{"id":"example","description":"Synthetic empty fixture","selection":"No occurrences selected","files":[]},"sources":[],"consultations":[],"evidence":[],"works":[],"editions":[],"witnesses":[],"datings":[],"lexemes":[],"forms":[],"occurrences":[],"identifications":[],"relations":[],"attestationReports":[],"gaps":[],"dossiers":[]}
```

Counts describe selected occurrences only. Accepted assignments are `assigned` with `reviewed` status only. Assigned `reported` records have a separate bucket and never enter the default accepted counts or earliest frontier; candidate/disputed/unresolved records are separately reported. Earliest uses only reviewed assignments and returns direct occurrences separately from reported claims, with original evidence IDs and date expressions. Reported-axis results are grouped by `dateRole`, with separate frontiers and no cross-role chronological competition. Witness/work axes expose incompatible-role reports in `ineligibleReports`. Positively assigned occurrences cannot identify a reconstructed lexeme; verified report links require a matching reviewed assignment. Default axis is witness. Dossier word positions are editorial selection metadata, not a generic hardcoded corpus validation rule.
