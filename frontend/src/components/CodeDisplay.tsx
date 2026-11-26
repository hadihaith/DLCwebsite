import { motion } from 'motion/react'

export function CodeDisplay({ code }: { code: string }) {
  return (
    <div className="flex justify-center gap-2" aria-label={`Your code is ${code.split('').join(' ')}`}>
      {code.split('').map((digit, i) => (
        <motion.span
          key={i}
          aria-hidden
          initial={{ rotateX: -90, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1 }}
          transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 260, damping: 20 }}
          className="flex h-16 w-12 items-center justify-center rounded-md bg-council font-display text-4xl text-white tabular-nums sm:h-20 sm:w-14 sm:text-5xl"
        >
          {digit}
        </motion.span>
      ))}
    </div>
  )
}
