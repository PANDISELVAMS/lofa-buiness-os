import { motion } from "framer-motion";

const StatCard = ({ label, value, icon: Icon, accent = "purple", delay = 0 }) => {
  const accents = {
    purple: "from-brand-purple/20 text-brand-purple",
    blue: "from-brand-blue/20 text-brand-blue",
    green: "from-brand-green/20 text-brand-green",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="card p-5"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br ${accents[accent]} to-transparent`}>
          {Icon && <Icon size={18} />}
        </div>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
    </motion.div>
  );
};

export default StatCard;
