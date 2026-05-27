import { ArrowRight, Users, FileText, Search, Building, Lightbulb } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useLanguage } from './LanguageProvider';
import { useAuth } from './AuthProvider';
import cityImage from '../../imports/6.png';

// Fixed Unified Card Component with Dark Mode Support
const UnifiedCard = ({ 
  children, 
  className = "", 
  hover = true,
  variant = "default"
}: { 
  children: React.ReactNode, 
  className?: string,
  hover?: boolean,
  variant?: "default" | "stat" | "trust" | "service"
}) => {
  const baseClasses = "bg-card dark:bg-card border border-border/50 rounded-2xl p-6 shadow-sm transition-all duration-300";
  const hoverClasses = hover ? "hover:shadow-lg hover:border-primary/20 hover:-translate-y-1" : "";
  
  // Variant-specific classes for consistent dimensions
  const variantClasses = {
    service: "min-h-[160px] flex flex-col",
    stat: "min-h-[160px] flex flex-col justify-center text-center",
    trust: "min-h-[80px] flex flex-col justify-center p-3",
    default: ""
  };
  
  return (
    <div className={`${baseClasses} ${hoverClasses} ${variantClasses[variant]} ${className}`}>
      {children}
    </div>
  );
};

export function HeroSection() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  const handleServiceClick = (path: string) => {
    if (path === '/startup' && !isLoggedIn) {
      navigate('/login');
    } else {
      navigate(path);
    }
  };

  const popularServices = [
    {
      icon: FileText,
      title: t.service_population,
      subtitle: t.service_population_desc,
      popular: true,
      path: '/map'
    },
    {
      icon: Search,
      title: t.service_tax_payment,
      subtitle: t.service_tax_desc,
      popular: true,
      path: '/search'
    },
    {
      icon: Users,
      title: t.service_support,
      subtitle: t.service_support_desc,
      popular: false,
      path: '/prediction'
    },
    {
      icon: Lightbulb,
      title: t.service_startup,
      subtitle: t.service_startup_desc,
      popular: true,
      path: '/startup'
    },
    {
      icon: Building,
      title: t.service_business_permit,
      subtitle: t.service_business_desc,
      popular: false,
      path: '/simulation'
    }
  ];

  return (
    <section className="min-h-screen relative overflow-hidden bg-gradient-to-br from-background via-secondary/20 to-background pt-16">

      {/* Background Image */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: `url(${cityImage})`,
            backgroundPosition: 'center'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/20 to-background/40" />
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-primary/3 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-primary/2 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center min-h-screen py-16 text-center">

          {/* Hero Title and CTA Section */}
          <div className="relative w-full mb-12">
            {/* Content */}
            <div className="relative z-10 py-16">
              {/* Headline - Better Typography */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.1 }}
                className="space-y-6 mb-8"
              >
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">{t.hero_title_1}<br /><span className="bg-gradient-to-r from-primary via-emerald-600 to-emerald-700 bg-clip-text text-transparent text-2xl sm:text-3xl lg:text-3xl">{t.hero_title_2}</span></h1>

                {(t.hero_description || t.hero_features) && (
                  <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                    className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed"
                  >
                    {t.hero_description}
                    {t.hero_features && (
                      <span className="block text-foreground font-medium mt-2">
                        {t.hero_features}
                      </span>
                    )}
                  </motion.p>
                )}
              </motion.div>

              {/* Professional CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="flex flex-wrap justify-center gap-4"
              >
                {/* Primary CTA */}
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    size="lg"
                    className="bg-primary hover:bg-primary/90 px-8 py-3.5 text-base font-semibold rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 group"
                    onClick={() => navigate('/search')}
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    {t.hero_cta_primary}
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
              </motion.div>
            </div>
          </div>

          {/* Service Cards - Improved Layout */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="w-full max-w-5xl mb-12 relative"
          >
            {/* White Background Rectangle */}
            <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/60 backdrop-blur-md rounded-3xl shadow-xl -m-8 p-8" style={{ zIndex: -1 }} />

            <div className="relative z-10 p-8">
              {(t.hero_main_services || t.hero_services_desc) && (
                <div className="text-center mb-8">
                  {t.hero_main_services && <h3 className="text-xl font-semibold text-foreground mb-2">{t.hero_main_services}</h3>}
                  {t.hero_services_desc && <p className="text-sm text-muted-foreground">{t.hero_services_desc}</p>}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {popularServices.map((service, index) => (
                <motion.div
                  key={service.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.7 + index * 0.1 }}
                  whileHover={{
                    y: -4,
                    scale: 1.02,
                    transition: { duration: 0.2 }
                  }}
                  onClick={() => handleServiceClick(service.path)}
                  className="group relative cursor-pointer h-full"
                >
                  <UnifiedCard variant="service" className="relative h-full">
                    {service.popular && (
                      <Badge className="absolute -top-2 -right-2 bg-primary/10 text-primary border border-primary/20 text-xs px-2 py-1 font-medium z-10">
                        {t.popular_label}
                      </Badge>
                    )}
                    
                    {/* Icon - Fixed at top */}
                    <div className="w-12 h-12 bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-primary/15 group-hover:border-primary/30 transition-all duration-300 flex-shrink-0">
                      <service.icon className="w-6 h-6 text-primary" />
                    </div>
                    
                    {/* Content - Flexible space */}
                    <div className="flex-1 flex flex-col text-left">
                      <h4 className="font-semibold text-base text-foreground mb-2 group-hover:text-primary transition-colors leading-tight">
                        {service.title}
                      </h4>
                      {service.subtitle && (
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {service.subtitle}
                        </p>
                      )}
                    </div>
                  </UnifiedCard>
                </motion.div>
              ))}
            </div>
            </div>
          </motion.div>

          {/* Stats Cards - Consistent Height */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="w-full max-w-5xl space-y-8"
          >

            
          </motion.div>



          {/* Subtle Scroll Indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.7 }}
            className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
          >
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="w-5 h-8 border border-muted-foreground/30 rounded-full flex justify-center"
            >
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-1 h-2 bg-muted-foreground/50 rounded-full mt-1.5"
              />
            </motion.div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}