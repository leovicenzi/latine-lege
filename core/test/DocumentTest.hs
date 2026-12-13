{-# LANGUAGE OverloadedStrings #-}
module DocumentTest (documentTests) where

import Control.Monad (forM_)
import Data.Either (isLeft, isRight)
import qualified Data.List.NonEmpty as NE
import Data.Text (Text)
import qualified Data.Text as T
import System.Exit (exitFailure)
import qualified LatineLege.Document as D
import qualified LatineLege.Document.Codec as C
import LatineLege.JSON
import LatineLege.Types
import LatineLege.Validation

assert :: String -> Bool -> IO ()
assert name ok = if ok then putStrLn ("PASS " ++ name) else putStrLn ("FAIL " ++ name) >> exitFailure

set :: Text -> Value -> Value -> Value
set key value (Object fields) = Object ((key,value):filter ((/= key) . fst) fields)
set _ _ value = value
remove :: Text -> Value -> Value
remove key (Object fields) = Object (filter ((/= key) . fst) fields)
remove _ value = value
changeFirst :: Text -> (Value -> Value) -> Value -> Value
changeFirst key change root = case records root key of
  value:rest -> set key (Array (change value:rest)) root
  [] -> error "Incomplete rich fixture (test bug)"

-- The rich fixture deliberately contains every entity kind. Shape checking is
-- the typed decoder itself; deleting any declared field must fail before a
-- validated Dataset can be constructed. These tests never use research bodies.
documentTests :: Value -> IO ()
documentTests fixture = do
  doc <- either (\problem -> putStrLn problem >> exitFailure) pure (C.parseDocument fixture)
  assert "typed document preserves every field canonically" (canonicalJSON (C.documentJSON doc) == canonicalJSON fixture)
  assert "typed document codec roundtrip" (C.parseDocument (C.documentJSON doc) == Right doc)
  validated <- either (\problem -> putStrLn problem >> exitFailure) pure (validateDataset fixture)
  assert "Dataset stores the typed document" (datasetDocument validated == doc)
  assert "typed snapshot ID retains exact spelling" (idText (D.snapshotId (D.documentSnapshot doc)) == textField (field fixture "snapshot") "id")
  forM_ entityLists $ \list -> do
    let values = records fixture list
    assert ("rich typed fixture contains entity list: " ++ T.unpack list) (not (null values))
    case values of
      firstValue@(Object fields):_ -> do
        forM_ (map fst fields) $ \key ->
          assert ("typed decoder requires " ++ T.unpack list ++ "." ++ T.unpack key)
            (isLeft (C.parseDocument (changeFirst list (remove key) fixture)))
        assert ("typed decoder rejects duplicate member: " ++ T.unpack list)
          (isLeft (C.parseDocument (changeFirst list (\v -> case v of
            Object fs -> Object (fields ++ fs)
            _ -> v) fixture)))
        assert ("typed validation rejects duplicate identity: " ++ T.unpack list)
          (isLeft (validateDataset (set list (Array (firstValue:values)) fixture)))
      _ -> error "Non-object rich fixture (test bug)"
  case D.documentConsultations doc of
    first:_ -> do
      assert "typed acquisition mode is local material" (D.consultationMode first == D.LocalMaterial)
      assert "typed consultation status is used" (D.consultationStatus first == D.Used)
      assert "typed examination is independent of timestamp" (D.consultationReadState first == D.Examined && D.consultationObtainedAt first == Nothing)
    [] -> error "No consultation in rich fixture"
  case D.documentOccurrences doc of
    first:_ -> do
      assert "occurrence evidence structurally nonempty" (not (null (NE.toList (D.occurrenceEvidence first))))
      assert "occurrence usage is running text" (D.occurrenceUsage first == D.RunningText)
      assert "address remains one based" (fmap D.addressWord (D.occurrenceAddress first) == Just 1)
    [] -> error "No occurrence in rich fixture"
  let unknownTime = changeFirst "consultations" (set "readAt" Null) fixture
      offsetTime = "2026-12-11T10:00:00.123+01:00"
      offset = changeFirst "consultations" (set "readAt" (String offsetTime)) fixture
      unknownReference = changeFirst "occurrences" (set "form" (String "missing")) fixture
  assert "typed codec accepts examined with unknown read time" (case C.parseDocument unknownTime of
    Right value -> all ((== Nothing) . D.consultationReadAt) (D.documentConsultations value)
    Left _ -> False)
  assert "typed timestamp keeps timezone and precision" (case C.parseDocument offset of
    Right value -> map (fmap D.timestampText . D.consultationReadAt) (D.documentConsultations value) == [Just offsetTime]
    Left _ -> False)
  assert "structural decoding does not certify references" (isRight (C.parseDocument unknownReference) && isLeft (validateDataset unknownReference))
  forM_ [(D.WorkCompositionRole,"work_composition"),(D.WitnessProductionRole,"witness_production"),(D.EditionPublicationRole,"edition_publication"),(D.UnresolvedRole,"unresolved")] $ \(role,wire) -> do
    let changed = changeFirst "attestationReports" (set "dateRole" (String wire)) fixture
    assert ("typed report role remains distinct: " ++ T.unpack wire) (case C.parseDocument changed of
      Right value -> map D.reportDateRole (D.documentReports value) == [role] && C.dateRoleText role == wire
      Left _ -> False)
