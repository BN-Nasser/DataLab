D = {}; G = {}
D['ocr.data.1'] = """A fine-tuning dataset is a list of records.

```
{"image": "page_001.png", "text": "النص الصحيح", "source": "scan"}
```

**What does this mean?** **Validate** before training: the image file exists, the text is not empty, no duplicates, the language is right. One bad record can teach the model a wrong habit."""
D['ocr.data.2'] = """Keep part of the data away from training so the test is honest.

| Set | Use | Typical share |
|---|---|---|
| train | the model learns from it | 80 percent |
| validation | measure quality, never trained on | 20 percent |

Shuffle with a fixed **seed** so you get the same split every time.

**What does this mean?** If validation pages were in training, the score would look better than it really is."""
D['ocr.ft.1'] = """A **VLM** (vision-language model) reads an image plus a prompt and answers in text, so it can do OCR, including Arabic.

Pick by:
1. Arabic accuracy on your own 20 sample pages.
2. Size: does it fit your GPU?
3. Licence: is commercial use allowed?
4. Speed.

Recipe: collect image-text pairs, split train/validation, fine-tune with LoRA, measure the character error rate on validation. Nothing is run in the app (CHECKED BY PATTERN)."""
D['ocr.ft.2'] = """**CER** (character error rate) = edit distance divided by the reference length.

**Edit distance** is the fewest inserts, deletes and replacements to turn one text into the other.

Example: reference `kitten` (6), output `sitten`: 1 replacement, so CER = 1/6, about 0.17.

**What does this mean?** Lower is better; 0 is perfect. **WER** is the same idea on words."""
D['ocr.offer.1'] = """Wrap the model in a small **FastAPI** service.

| Piece | Why |
|---|---|
| `POST /ocr` (image upload, returns JSON text) | the product |
| `/health` | for monitoring |
| Dockerfile | repeatable deployment |
| size and type limits, timeout | protects the server |

**What does this mean?** Do not store customer images unless agreed. Document the call with a `curl` example. Nothing is executed in the app (CHECKED BY PATTERN)."""
D['ocr.offer.2'] = """A one-page offer answers six questions.

| Question | Example |
|---|---|
| Who | law firms with scanned Arabic documents |
| What | searchable text with a stated accuracy on a sample |
| How | 3 steps: send samples, test result, full batch |
| Price and time | one clear first package |
| Proof | a before/after sample |
| Start | how to contact you |

**What does this mean?** Honest limits build trust: say what you cannot read well (handwriting, poor scans)."""
