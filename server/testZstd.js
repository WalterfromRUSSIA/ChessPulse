const { ZstdCodec } = require('zstd-codec');
console.log(Object.keys(ZstdCodec));
ZstdCodec.run((binding) => {
  console.log(Object.getOwnPropertyNames(binding).filter(k => typeof binding[k] === 'function'));
  // Check for streaming
  console.log('Streaming:', typeof binding.Streaming);
  console.log('StreamingDecompress:', typeof binding.StreamingDecompress);
});
