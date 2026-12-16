// Adaptador de pesquisa: consulta a API pública do LemCore sem GUI.
// Compilar somente no checkout externo, sem distribuir binário ou léxico.
#include "lemCore.h"
#include <QSet>
#include <cstdio>

int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    const auto args = app.arguments();
    if (args.size() != 2 && !(args.size() == 3 && args.at(2) == "--extensao")) return 2;
    QTextStream input(stdin), output(stdout);
    input.setCodec("UTF-8");
    output.setCodec("UTF-8");
    LemCore core(nullptr, args.at(1));
    if (args.size() == 3) core.setExtension(true);
    while (!input.atEnd()) {
        const auto query = input.readLine();
        if (query.isEmpty()) return 2;
        const auto matches = core.lemmatiseM(query, false);
        QSet<QString> entries;
        for (auto it = matches.cbegin(); it != matches.cend(); ++it) {
            const auto lemma = it.key();
            auto pos = lemma->pos();
            pos.remove(QChar::Null); // O provedor usa NUL para categoria ausente.
            entries.insert(lemma->cle() + '\t' + lemma->grq() + '\t' + pos);
        }
        auto sorted = entries.values();
        sorted.sort(Qt::CaseSensitive);
        output << "=== " << query << " ===\n";
        for (const auto& entry : sorted) output << entry << '\n';
    }
    return output.status() == QTextStream::Ok ? 0 : 1;
}
