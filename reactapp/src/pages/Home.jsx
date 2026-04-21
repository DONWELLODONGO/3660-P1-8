import heroImg from '../assets/hero.jpg'

export default function Home() {
  return (
    <section className="hero">
      <h1>When you need technology done right</h1>
      <h2>TechSales Pro</h2>
      <p className="lead">
        TechSales Pro delivers expert technology sales consulting and
        solutions for businesses pursuing digital transformation. Our team
        pairs deep technical knowledge with proven sales strategy to help
        you choose, buy, and deploy the right technology.
      </p>
      <img src={heroImg} alt="TechSales Pro - technology solutions" />
    </section>
  )
}
