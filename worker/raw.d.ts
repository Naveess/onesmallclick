// Vite gives a file's text for an import that ends in ?raw (worker/planet.ts reads theme.css's colours this way).
declare module "*.css?raw" {
  const text: string;
  export default text;
}
