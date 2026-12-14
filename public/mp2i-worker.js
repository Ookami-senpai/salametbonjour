import { Clang, LLD, setUpSysroot } from '/compiler/index.js';
import { WASI, WASIProcExit, File, OpenFile, ConsoleStdout } from '/wasi/index.js';

async function compileC(source) {
  let diagnostics = '';
  const capture = text => { diagnostics += `${text}\n`; };
  const driver = await Clang({ thisProgram: 'clang', printErr: capture });
  driver.FS.writeFile('main.c', source);
  driver.FS.mkdirTree('/lib/wasm32-wasi');
  driver.FS.writeFile('/lib/wasm32-wasi/crt1-command.o', new Uint8Array(0));
  const driverStatus = driver.callMain(['-x', 'c', 'main.c', '--target=wasm32-wasi', '-std=c17', '-O0', '-###']);
  if (driverStatus !== 0) return { module: null, compileOutput: diagnostics };
  const lineArgs = marker => {
    const line = diagnostics.split('\n').find(value => value.includes(marker));
    if (!line) throw new Error('Impossible de préparer la compilation C.');
    return Array.from(line.matchAll(/"([^"]*)"/g), match => match[1]).slice(1);
  };
  const compilerArgs = lineArgs('-cc1');
  const linkerArgs = lineArgs('wasm-ld');
  const outputName = args => {
    const index = args.indexOf('-o');
    if (index < 0 || !args[index + 1]) throw new Error('Fichier de compilation introuvable.');
    return args[index + 1];
  };
  const objectName = outputName(compilerArgs);
  const binaryName = outputName(linkerArgs);
  diagnostics = '';
  const response = await fetch('/compiler/sysroot.tar');
  if (!response.ok) throw new Error('Chargement des bibliothèques C impossible.');
  const sysroot = await response.arrayBuffer();
  const compiler = await Clang({ thisProgram: 'clang', printErr: capture });
  compiler.FS.writeFile('main.c', source);
  setUpSysroot(compiler, sysroot);
  if (compiler.callMain(compilerArgs) !== 0) return { module: null, compileOutput: diagnostics };
  const object = compiler.FS.readFile(objectName, { encoding: 'binary' });
  const linker = await LLD({ thisProgram: 'wasm-ld', printErr: capture });
  linker.FS.writeFile(objectName, object);
  setUpSysroot(linker, sysroot);
  if (linker.callMain(linkerArgs) !== 0) return { module: null, compileOutput: diagnostics };
  return { module: await WebAssembly.compile(linker.FS.readFile(binaryName, { encoding: 'binary' })), compileOutput: diagnostics };
}

self.onmessage = async event => {
  const { source, stdin } = event.data;
  try {
    self.postMessage({ stage: 'compile' });
    const result = await compileC(source);
    if (!result.module) {
      self.postMessage({ stage: 'done', ok: false, output: result.compileOutput || 'La compilation a échoué.' });
      return;
    }
    self.postMessage({ stage: 'run' });
    let output = '';
    const decoder = new TextDecoder();
    const write = data => {
      output += decoder.decode(data, { stream: true });
      if (output.length > 20000) throw new Error('Sortie trop volumineuse : programme arrêté.');
    };
    const fds = [
      new OpenFile(new File(new TextEncoder().encode(stdin))),
      new ConsoleStdout(write),
      new ConsoleStdout(write)
    ];
    const wasi = new WASI([], [], fds);
    const instance = await WebAssembly.instantiate(result.module, { wasi_snapshot_preview1: wasi.wasiImport });
    let exitCode = 0;
    try {
      exitCode = wasi.start(instance);
    } catch (error) {
      if (!(error instanceof WASIProcExit)) throw error;
      exitCode = error.code;
    }
    output += decoder.decode();
    self.postMessage({ stage: 'done', ok: exitCode === 0, output: output || '(aucune sortie)', exitCode, diagnostics: result.compileOutput });
  } catch (error) {
    self.postMessage({ stage: 'done', ok: false, output: error.message || 'Échec de compilation ou d’exécution.' });
  }
};
