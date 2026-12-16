const message = "Your life's changing. Don't just find a place — find what's next. Whether you're moving closer to family or making room for more, our agents help you find a home that fits."
const words = message.split(' ')

export default function WhyFind() {
  return (
    <section
      className="why-find absolute inset-x-[9%] bottom-[10%] z-5 grid grid-cols-2 items-start font-semibold compact:inset-x-[7%] compact:bottom-[8%] compact:grid-cols-1 compact:gap-4 motion-reduce:static motion-reduce:bg-white motion-reduce:px-[9%] motion-reduce:py-[12vh]"
      aria-labelledby="why-title"
    >
      <h2 id="why-title" className="mt-[.35em] text-[clamp(14px,1.15vw,20px)]">Why LANDHUB</h2>
      <p className="text-[clamp(24px,min(2.65vw,5svh),60px)] leading-[1.08] tracking-[-.05em] text-pretty compact:text-[clamp(19px,min(6.6vw,5svh),32px)]">
        <span className="sr-only">{message}</span>
        <span aria-hidden="true">
          {words.map((word, index) => (
            <span key={index}><span data-word className="inline-block">{word}</span>{' '}</span>
          ))}
        </span>
      </p>
    </section>
  )
}
