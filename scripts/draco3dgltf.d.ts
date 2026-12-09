declare module 'draco3dgltf' {
  interface DracoModule {
    createDecoderModule(): Promise<unknown>;
  }
  const draco3d: DracoModule;
  export default draco3d;
}
