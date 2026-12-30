# Data and licensing

The development fixture is synthetic and original to this project; its numbers are **not** embeddings.

The optional NLP pipeline is designed for **Stanford GloVe** pretrained word vectors, project page: https://nlp.stanford.edu/projects/glove/ . The Stanford site describes vector licensing as the Public Domain Dedication and License (PDDL 1.0); the GloVe source code is separately Apache 2.0. This project does not bundle, redistribute, or download GloVe automatically. Before using a release, record its exact archive URL, release identifier, SHA-256, and permission assessment. The input vocabulary comes only from the supplied model and is limited to deterministic, alphabetic tokens; a publication-grade common-word frequency list may require separately licensed data.

No third-party JavaScript dependencies, tracking SDKs, images, or paid APIs are bundled.
