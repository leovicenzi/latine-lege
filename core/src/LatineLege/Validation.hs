{-# LANGUAGE OverloadedStrings #-}
module LatineLege.Validation
  ( Dataset, datasetJSON, importDataset, validateDataset, exportDataset, lookupEntity ) where

import qualified Data.ByteString.Lazy as BL
import Data.Text (Text)
import qualified Data.Text as T
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Control.Monad (forM_, unless, when)
import LatineLege.JSON

-- Constructor intentionally private: queries cannot receive an unchecked dataset.
newtype Dataset = Dataset { datasetJSON :: Value } deriving Show
-- Local Value retains object order and number lexemes. Dataset equality ignores
-- those incidental representations, as the previous documentary Value did.
-- The documentary encoder canonicalizes integral spellings without changing
-- strings or array order. This comparison never writes back to source files.
instance Eq Dataset where
  a == b = exportDataset a == exportDataset b
importDataset :: BL.ByteString -> Either String Dataset
importDataset bytes = decodeJSON bytes >>= validateDataset
exportDataset :: Dataset -> BL.ByteString
exportDataset = canonicalJSON . datasetJSON
lookupEntity :: Dataset -> Text -> Text -> Maybe Value
lookupEntity d list ident = findEntity (datasetJSON d) list ident
findEntity :: Value -> Text -> Text -> Maybe Value
findEntity root list ident = case filter (\v -> textField v "id" == ident) (records root list) of
  [v] -> Just v
  _ -> Nothing

validateDataset :: Value -> Either String Dataset
validateDataset root = do
  checkShape root
  forM_ entityLists $ \list -> do
    let key = if list == "dossiers" then "lexeme" else "id"
        ids = map (`textField` key) (records root list)
    unless (length ids == S.size (S.fromList ids)) (Left ("Duplicate " ++ T.unpack list ++ " " ++ T.unpack key))
  let tables = M.fromList [(list,S.fromList [textField v "id" | v <- records root list]) | list <- entityLists]
      ref list v = case v of
        Null -> Right ()
        String t | maybe False (S.member t) (M.lookup list tables) -> Right ()
        _ -> Left ("Invalid reference to " ++ T.unpack list ++ ": " ++ show v)
      refs list v = mapM_ (ref list . String) (textList v)
      r list obj k = ref list (field obj k)
      ev obj = refs "evidence" (field obj "evidence")
      entity list t = maybe (Left ("Missing " ++ T.unpack list ++ ": " ++ T.unpack t)) Right (findEntity root list t)
      primary obj = do
        es <- mapM (entity "evidence") (textList (field obj "evidence"))
        unless (any (\e -> textField e "mode" == "direct_reading") es) (Left "Actual occurrences require directly read evidence")
      evidenceFor obj = ev obj >> primary obj
  forM_ (records root "consultations") $ \v -> do
    r "sources" v "source"
    unless (field v "readAt" == Null || textField v "readState" == "examined") (Left "A reading timestamp requires examined readState")
    unless (textField v "status" /= "used" || textField v "readState" == "examined") (Left "Used consultation requires an examined body, not an invented timestamp")
  forM_ (records root "evidence") $ \v -> do
    r "sources" v "source"; r "consultations" v "consultation"
    c <- entity "consultations" (textField v "consultation")
    unless (textField v "source" == textField c "source") (Left "Evidence/consultation source mismatch")
    unless (textField c "status" == "used" && textField c "readState" == "examined") (Left "Evidence requires a used consultation with examined body (readState)")
  forM_ (records root "witnesses") $ \v -> r "works" v "work" >> r "editions" v "edition"
  forM_ (records root "datings") $ \v -> do
    ev v
    let t = field v "target"
    case textField t "type" of
      "work_composition" -> r "works" t "work"
      "witness_production" -> r "witnesses" t "witness"
      "edition_publication" -> r "editions" t "edition"
      _ -> Left "Invalid date target"
  forM_ (records root "occurrences") $ \v -> do
    r "forms" v "form"; r "witnesses" v "witness"; evidenceFor v
  let assignments = records root "identifications"
      assignedOccurrences = map (`textField` "occurrence") assignments
  unless (length assignedOccurrences == S.size (S.fromList assignedOccurrences)) (Left "Multiple current identifications for one occurrence")
  forM_ assignments $ \v -> do
    r "occurrences" v "occurrence"; ev v
    let d = field v "decision"
    case textField d "type" of
      "assigned" -> do
        r "lexemes" d "lexeme"
        l <- entity "lexemes" (textField d "lexeme")
        when (textField l "status" == "reconstructed") (Left "An occurrence cannot be assigned to an unattested reconstruction")
      "candidates" -> refs "lexemes" (field d "lexemes")
      _ -> pure ()
  forM_ (records root "relations") $ \v -> do
    ev v
    let s = field v "statement"
    case textField s "type" of
      "inflection_of" -> r "forms" s "form" >> r "lexemes" s "lexeme"
      "spelling_variant_of" -> r "forms" s "form" >> r "forms" s "variant"
      "cognate_with" -> r "lexemes" s "left" >> r "lexemes" s "right"
      "contrast_with" -> r "lexemes" s "left" >> r "lexemes" s "right"
      _ -> r "lexemes" s "descendant" >> r "lexemes" s "ancestor"
  forM_ (records root "attestationReports") $ \v -> do
    r "lexemes" v "lexeme"; r "forms" v "form"; ev v
    r "occurrences" v "verifiedOccurrence"
    when (field v "verifiedOccurrence" /= Null) $ do
      o <- entity "occurrences" (textField v "verifiedOccurrence")
      unless (field v "form" == Null || field v "form" == field o "form") (Left "Report verified occurrence has different form")
      let matching = [i | i <- assignments, field i "occurrence" == field v "verifiedOccurrence", textField i "status" == "reviewed", textField (field i "decision") "type" == "assigned", field (field i "decision") "lexeme" == field v "lexeme"]
      unless (not (null matching)) (Left "Report verified occurrence lacks a reviewed matching lexeme identification")
  forM_ (records root "gaps") $ \v -> r "lexemes" v "lexeme"
  forM_ (records root "dossiers") $ \v -> do
    r "lexemes" v "lexeme"
    forM_ (records v "notes") ev
    refs "relations" (field v "relations"); refs "attestationReports" (field v "reports"); refs "gaps" (field v "gaps")
    forM_ (textList (field v "reports")) $ \i -> do
      report <- entity "attestationReports" i
      unless (field report "lexeme" == field v "lexeme") (Left "Dossier links report for a different lexeme")
    forM_ (textList (field v "gaps")) $ \i -> do
      gap <- entity "gaps" i
      unless (field gap "lexeme" == Null || field gap "lexeme" == field v "lexeme") (Left "Dossier links gap for a different lexeme")
  pure (Dataset root)
