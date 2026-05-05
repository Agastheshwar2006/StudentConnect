const Filter = require('bad-words');

const filter = new Filter();

// Add custom words to filter
filter.addWords('spam', 'scam');

const filterProfanity = (text) => {
  try {
    const isClean = filter.isProfane(text) === false;
    const cleaned = filter.clean(text);
    return {
      original: text,
      cleaned,
      isClean,
      wasFiltered: !isClean
    };
  } catch (err) {
    return {
      original: text,
      cleaned: text,
      isClean: true,
      wasFiltered: false
    };
  }
};

const profanityMiddleware = (req, res, next) => {
  if (req.body && req.body.content) {
    const result = filterProfanity(req.body.content);
    req.body.content = result.cleaned;
    req.body.wasFiltered = result.wasFiltered;
  }
  next();
};

module.exports = { filterProfanity, profanityMiddleware };
