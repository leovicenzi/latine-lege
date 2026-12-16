QT = core
CONFIG += console c++11
CONFIG -= app_bundle
TARGET = coll-sonda
isEmpty(COLL_SRC): error(Indique COLL_SRC com o diretório src do checkout Collatinus)
INCLUDEPATH += $$COLL_SRC
SOURCES += sonda-collatinus.cpp $$COLL_SRC/lemCore.cpp $$COLL_SRC/ch.cpp \
           $$COLL_SRC/lemme.cpp $$COLL_SRC/modele.cpp $$COLL_SRC/irregs.cpp
HEADERS += $$COLL_SRC/lemCore.h $$COLL_SRC/lemme.h $$COLL_SRC/modele.h $$COLL_SRC/irregs.h
