import { useAccount } from 'wagmi';
import Shuffle from '../components/animations/Shuffle';
import FloatingLines from '../components/animations/FloatingLines';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { Link } from 'react-router-dom';
import { ProtocolStats, UserStats } from '../components/dashboard';

const Home = () => {
  const { isConnected } = useAccount();

  return (
    <div className="relative">
      {/* Hero Section with FloatingLines Background */}
      <section className="relative h-[60vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <FloatingLines
            linesGradient={['#888888', '#666666', '#555555']}
            enabledWaves={['top', 'middle', 'bottom']}
            lineCount={[8, 12, 15]}
            lineDistance={[6, 5, 4]}
            bendRadius={5.0}
            bendStrength={-0.5}
            interactive={true}
            parallax={true}
            parallaxStrength={0.15}
            animationSpeed={0.8}
            mixBlendMode="screen"
          />
        </div>
        
        <div className="relative z-10 text-center px-4">
          <Shuffle
            text="HyperDAG"
            tag="h1"
            className="text-4xl md:text-6xl font-pixel text-primary mb-4"
            shuffleDirection="right"
            duration={0.35}
            animationMode="evenodd"
            shuffleTimes={1}
            ease="power3.out"
            stagger={0.03}
            threshold={0.1}
            triggerOnce={true}
            triggerOnHover={false}
            respectReducedMotion={true}
          />
          <p className="text-xl md:text-2xl text-white mt-6 max-w-2xl mx-auto">
            Lend, Borrow, and Earn on the BlockDAG Network
          </p>
          
          {!isConnected && (
            <div className="mt-8">
              <p className="text-white mb-4">Connect your wallet to get started</p>
            </div>
          )}
        </div>
      </section>

      {/* Protocol Stats Section */}
      <section className="relative py-12">
        <div className="absolute inset-0 z-0 opacity-20">
          <FloatingLines
            linesGradient={['#555555', '#444444', '#333333']}
            enabledWaves={['middle', 'bottom']}
            lineCount={[8, 10]}
            lineDistance={[6, 5]}
            bendRadius={3.0}
            bendStrength={-0.2}
            interactive={false}
            parallax={false}
            animationSpeed={0.5}
            mixBlendMode="screen"
          />
        </div>
        <div className="relative z-10 container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-8 text-center text-white">
            Protocol Statistics
          </h2>
          <ProtocolStats />
        </div>
      </section>

      {/* User Stats Section */}
      {isConnected && (
        <section className="relative py-12">
          <div className="absolute inset-0 z-0 opacity-20">
            <FloatingLines
              linesGradient={['#555555', '#444444', '#333333']}
              enabledWaves={['top', 'middle']}
              lineCount={[8, 10]}
              lineDistance={[6, 5]}
              bendRadius={3.0}
              bendStrength={-0.2}
              interactive={false}
              parallax={false}
              animationSpeed={0.5}
              mixBlendMode="screen"
            />
          </div>
          <div className="relative z-10 container mx-auto px-4">
            <h2 className="text-3xl font-bold mb-8 text-center text-white">
              Your Dashboard
            </h2>
            <UserStats />
          </div>
        </section>
      )}

      {/* Quick Actions */}
      <section className="container mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold mb-8 text-center text-white">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="hover:scale-105 transition-transform">
            <h3 className="text-xl font-bold mb-4 text-white">Lend</h3>
            <p className="text-white mb-6">
              Deposit your tokens and earn 3% APY
            </p>
            <Link to="/lend">
              <Button variant="primary" fullWidth>
                Start Lending
              </Button>
            </Link>
          </Card>
          
          <Card className="hover:scale-105 transition-transform">
            <h3 className="text-xl font-bold mb-4 text-white">Borrow</h3>
            <p className="text-white mb-6">
              Borrow against your collateral at 5% APY
            </p>
            <Link to="/borrow">
              <Button variant="secondary" fullWidth>
                Start Borrowing
              </Button>
            </Link>
          </Card>
          
          <Card className="hover:scale-105 transition-transform">
            <h3 className="text-xl font-bold mb-4 text-white">Liquidate</h3>
            <p className="text-white mb-6">
              Earn 10% bonus by liquidating positions
            </p>
            <Link to="/liquidate">
              <Button variant="outline" fullWidth>
                Find Positions
              </Button>
            </Link>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Home;



