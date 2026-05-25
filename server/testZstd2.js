const { ZstdCodec } = require('zstd-codec');
const fs = require('fs');

ZstdCodec.run((binding) => {
  const stream = new binding.Streaming();
  console.log(Object.getOwnPropertyNames(Object.getPrototypeOf(stream)));
});
