{-# LANGUAGE BangPatterns #-}
{-# LANGUAGE OverloadedStrings #-}
-- | Three independent graphical/editorial partitions, in first-seen order.
-- No stemming or lexical inference; lowercase is Python-compatible Unicode
-- lowercase, whereas provisional fallback groups use the separate normalization.
-- IO and the SHA-256 of the original family bytes belong to the caller.
module LatineLege.Build.Indices (buildIndexes, globalFrequency) where

import Control.Monad (foldM, unless)
import Data.List (sortOn)
import qualified Data.IntMap.Strict as IM
import qualified Data.Map.Strict as M
import qualified Data.Set as S
import Data.Text (Text)
import qualified Data.Text as T
import LatineLege.Build.Corpus
import LatineLege.Build.Editorial (asArray, asText, required, textField)
import qualified LatineLege.Build.JSON as J
import LatineLege.Build.Unicode (lowerText, normalize, wordsNormalized)

number :: Int -> J.Value
number = J.Number . T.pack . show
ints :: [Int] -> J.Value
ints = J.Array . map number

-- Metadata (including sources) has no semantic role in membership. Required
-- semantic fields are typed; duplicate forms are rejected even within a family.
familyRules :: J.Value -> Either String (M.Map Text (Text, Text))
familyRules value = do
  fs <- object value
  families <- required fs "families" >>= asArray
  snd <$> foldM family (S.empty, M.empty) families
  where
    object (J.Object fs) = Right fs
    object _ = Left "Expected family object"
    family (!seen, !rules) value' = do
      fs <- object value'
      key <- textField fs "key"
      label <- textField fs "label"
      unless (not (T.null key) && not (S.member key seen))
        (Left ("Duplicate or empty family: " ++ T.unpack key))
      forms <- required fs "forms" >>= asArray >>= mapM asText
      rules' <- foldM (form key label) rules forms
      pure (S.insert key seen, rules')
    form key label rules word = do
      exact <- checkedGraphicalWord word
      unless (normalize word == word && exact == word && not (M.member word rules))
        (Left ("Invalid or duplicate family form: " ++ T.unpack word))
      pure (M.insert word (key, label) rules)

data Form = Form !Text !Int ![Int]
data Group = Group !Text !Text !Bool ![Int] ![Int]
data Acc = Acc
  { _formLookup :: !(M.Map Text Int), groupLookup :: !(M.Map Text Int)
  , formRows :: !(IM.IntMap Form), groupRows :: !(IM.IntMap Group)
  }

emptyAcc :: Acc
emptyAcc = Acc M.empty M.empty IM.empty IM.empty

addToken :: M.Map Text (Text, Text) -> Acc -> Token -> Acc
addToken rules (Acc fids gids fs gs) token = Acc fids' gids' fs' gs'
  where
    word = tokenExact token
    normalized = normalize word
    (key, label, proposed) = case M.lookup normalized rules of
      Just (family, name) -> ("family:" <> family, name, True)
      Nothing -> ("form:" <> normalized, normalized, False)
    oldGid = M.lookup key gids
    gid = maybe (M.size gids + 1) id oldGid
    gids' = case oldGid of Nothing -> M.insert key gid gids; Just _ -> gids
    gs0 = case oldGid of
      Nothing -> IM.insert gid (Group key label proposed [] []) gs
      Just _ -> gs
    oldFid = M.lookup word fids
    fid = maybe (M.size fids + 1) id oldFid
    fids' = case oldFid of Nothing -> M.insert word fid fids; Just _ -> fids
    position = tokenGlobal token
    fs' = case oldFid of
      Nothing -> IM.insert fid (Form word gid [position]) fs
      Just _ -> IM.adjust (\(Form w g ps) -> Form w g (position:ps)) fid fs
    -- Membership and positions are updated per occurrence. New exact forms add
    -- their ID once; reverse accumulators avoid quadratic position appending.
    gs' = IM.adjust (\(Group k l p members positions) ->
      Group k l p (case oldFid of Nothing -> fid:members; Just _ -> members)
        (position:positions)) gid gs0

data Lower = Lower !Text ![Int] !Int

lowercase :: IM.IntMap Form -> (IM.IntMap Lower, [Int])
lowercase forms = (rows, reverse ids)
  where
    (_, rows, ids) = IM.foldlWithKey' step (M.empty, IM.empty, []) forms
    step (!lookup', !ls, !lids) fid (Form word _ positions) =
      let label = lowerText word
          found = M.lookup label lookup'
          lid = maybe (M.size lookup' + 1) id found
          lookup'' = case found of Nothing -> M.insert label lid lookup'; Just _ -> lookup'
          count = length positions
          ls' = case found of
            Nothing -> IM.insert lid (Lower label [fid] count) ls
            Just _ -> IM.adjust (\(Lower l members n) -> Lower l (fid:members) (n+count)) lid ls
      in (lookup'', ls', lid:lids)

buildIndexes :: Corpus -> Text -> J.Value -> Either String J.Value
buildIndexes corpus fingerprint familyJSON = do
  rules <- familyRules familyJSON
  let acc = foldl' (addToken rules) emptyAcc (flattenTokens corpus)
      fs = formRows acc
      gs = groupRows acc
      (ls, lids) = lowercase fs
      books = corpusBooks corpus
      verses = concatMap bookVerses books
      formJSON (Form word gid positions) = J.Array [J.String word, number gid, ints (reverse positions)]
      groupJSON (Group key label isProposed members positions) = J.Object
        [("key", J.String key), ("label", J.String label)
        ,("status", J.String (if isProposed then "proposed" else "orthographic"))
        ,("forms", ints (reverse members)), ("positions", ints (reverse positions))]
      lowerJSON (Lower label members _) = J.Object [("label",J.String label),("forms",ints (reverse members))]
      locations = [ints [verseWordStart v, bi, verseChapter v, verseNumber v, length (verseTokens v)]
                  | (bi,b) <- zip [0..] books, v <- bookVerses b]
      bookJSON b =
        let tokens = concatMap verseTokens (bookVerses b)
            exact = S.fromList (map tokenExact tokens)
            groups = S.fromList [groupLookup acc M.! groupKey (tokenExact t) | t <- tokens]
            groupKey w = case M.lookup (normalize w) rules of
              Just (k,_) -> "family:" <> k
              Nothing -> "form:" <> normalize w
        in J.Object [("book",J.String (bookId b)),("tokens",number (length tokens))
             ,("exact_types",number (S.size exact))
             ,("lowercase_types",number (S.size (S.map lowerText exact)))
             ,("group_types",number (S.size groups))]
      counts = [length ps | Form _ _ ps <- IM.elems fs]
      histogram = M.fromListWith (+) [(n,1 :: Int) | n <- counts]
      proposed = [g | g@(Group _ _ True _ _) <- IM.elems gs]
      groupCount (Group _ _ _ _ ps) = length ps
      groupForms (Group _ _ _ members _) = length members
      summary = J.Object
        [("books",number (length books))
        ,("chapters",number (sum [S.size (S.fromList (map verseChapter (bookVerses b))) | b <- books]))
        ,("verses",number (length verses)),("tokens",number (sum counts))
        ,("exact_types",number (IM.size fs)),("lowercase_types",number (IM.size ls))
        ,("group_types",number (IM.size gs))
        ,("lowercase_hapax",number (length [() | Lower _ _ 1 <- IM.elems ls]))
        ,("normalized_types",number (S.size (S.fromList [normalize w | Form w _ _ <- IM.elems fs])))
        ,("exact_hapax",number (M.findWithDefault 0 1 histogram))
        ,("group_hapax",number (length (filter ((==1) . groupCount) (IM.elems gs))))
        ,("proposed_families",number (length proposed))
        ,("proposed_tokens",number (sum (map groupCount proposed)))
        ,("proposed_exact_types",number (sum (map groupForms proposed)))
        ,("pending_groups",number (IM.size gs - length proposed))
        ,("top10_exact_tokens",number (sum (take 10 (sortOn negate counts))))
        ,("frequency_distribution",J.Array [ints [n,c] | (n,c) <- M.toAscList histogram])]
  pure (J.Object [("schema_version",number 2),("family_revision",J.String fingerprint)
    ,("forms",J.Array (map formJSON (IM.elems fs)))
    ,("lowercase_groups",J.Array (map lowerJSON (IM.elems ls))),("lowercase_ids",ints lids)
    ,("groups",J.Array (map groupJSON (IM.elems gs))),("locations",J.Array locations)
    ,("summary",summary),("books",J.Array (map bookJSON books))])

-- | Legacy Explorar population. Tokenization deliberately uses full verse text,
-- not exact-word forms: its regex/normalization contract is independent.
globalFrequency :: Corpus -> J.Value
globalFrequency corpus = J.Object
  [("tokens",number (sum (M.elems counts))),("distinct_forms",number (M.size counts))
  ,("verses",number (length verses)),("books",number (length books))
  ,("forms",J.Array [J.Array [J.String word,number count]
                    | (word,count) <- sortOn (\(w,n) -> (negate n,w)) (M.toList counts)])]
  where
    books = corpusBooks corpus
    verses = concatMap bookVerses books
    counts = foldl' (\m word -> M.insertWith (+) word (1 :: Int) m) M.empty
               (concatMap (wordsNormalized . verseText) verses)
