const Footer = () => {
  return (
    <footer className="bg-card border-t border-primary/20 mt-auto">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-sm text-primary">
            <p>© 2024 HyperDAG. Built on BlockDAG Network</p>
          </div>
          
          <div className="flex items-center gap-4 text-sm text-primary">
            <a 
              href="https://github.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
            <a 
              href="#" 
              className="hover:text-white transition-colors"
            >
              Docs
            </a>
            <a 
              href="#" 
              className="hover:text-white transition-colors"
            >
              Discord
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;



