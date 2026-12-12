-- SHA-256 (FIPS 180-4), for reproducible byte manifests, not authentication.
-- Self-contained: no process invocation, cryptographic package or network.
module LatineLege.Build.Hash (sha256) where

import Data.Bits
import qualified Data.ByteString as B
import qualified Data.List as L
import Data.Word (Word8, Word32, Word64)
import Numeric (showHex)

sha256 :: B.ByteString -> String
sha256 input = concatMap hexWord (L.foldl' compress initial (blocks padded))
  where
    n = B.length input
    zeros = (56 - (n + 1) `mod` 64) `mod` 64
    bitLength = fromIntegral n * 8 :: Word64
    suffix = [fromIntegral (bitLength `shiftR` bitOffset) | bitOffset <- [56,48..0]]
    padded = B.unpack input ++ [128] ++ replicate zeros 0 ++ suffix
    hexWord w = let s = showHex w "" in replicate (8 - length s) '0' ++ s

initial :: [Word32]
initial = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]

constants :: [Word32]
constants =
 [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5
 ,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174
 ,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da
 ,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967
 ,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85
 ,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070
 ,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3
 ,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]

blocks :: [a] -> [[a]]
blocks [] = []
blocks xs = let (a,b) = splitAt 64 xs in a : blocks b

word :: [Word8] -> Word32
word = L.foldl' (\n b -> n * 256 + fromIntegral b) 0

compress :: [Word32] -> [Word8] -> [Word32]
compress state bytes = strictWords (zipWith (+) state final)
  where
    seed = map word (groups4 bytes)
    schedule = seed ++ [small1 (schedule !! (i-2)) + schedule !! (i-7) + small0 (schedule !! (i-15)) + schedule !! (i-16) | i <- [16..63]]
    final = L.foldl' step state (zip constants schedule)
    step [a,b,c,d,e,f,g,h] (k,w) =
      let t1 = h + big1 e + choose e f g + k + w
          t2 = big0 a + majority a b c
      in strictWords [t1+t2,a,b,c,d+t1,e,f,g]
    step _ _ = error "Internal SHA-256 state length invariant"
    groups4 [] = []
    groups4 xs = let (a,b) = splitAt 4 xs in a : groups4 b

strictWords :: [Word32] -> [Word32]
strictWords xs = L.foldl' (\() w -> w `seq` ()) () xs `seq` xs

choose, majority :: Word32 -> Word32 -> Word32 -> Word32
choose x y z = (x .&. y) `xor` (complement x .&. z)
majority x y z = (x .&. y) `xor` (x .&. z) `xor` (y .&. z)
small0, small1, big0, big1 :: Word32 -> Word32
small0 x = rotateR x 7 `xor` rotateR x 18 `xor` shiftR x 3
small1 x = rotateR x 17 `xor` rotateR x 19 `xor` shiftR x 10
big0 x = rotateR x 2 `xor` rotateR x 13 `xor` rotateR x 22
big1 x = rotateR x 6 `xor` rotateR x 11 `xor` rotateR x 25
