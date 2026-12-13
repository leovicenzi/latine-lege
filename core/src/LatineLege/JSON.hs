-- | Documentary JSON boundary. Record shape checking is the typed decoder,
-- not a second schema table. Cross-reference validation remains in Validation.
module LatineLege.JSON
  ( Value(..), decodeJSON, canonicalJSON, checkShape, parseDate, parseDecision, parseStatement, parseTarget
  , dateJSON, decisionJSON, statementJSON, targetJSON, number, integer
  , records, field, textField, textList, entityLists, requireObject, strictObject
  ) where

import Control.Monad (void)
import qualified Data.ByteString.Lazy as BL
import LatineLege.Document.Codec (parseDocument)
import LatineLege.JSON.Primitives

-- Strings and arrays remain exact; canonical object/number representations
-- retain the previous public API behavior without storing unchecked JSON.
decodeJSON :: BL.ByteString -> Either String Value
decodeJSON bytes = do
  value <- parseJSONBytes bytes
  checkShape value
  pure (canonicalValue value)

checkShape :: Value -> Either String ()
checkShape = void . parseDocument
