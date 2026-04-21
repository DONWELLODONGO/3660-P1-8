import ServicesList from '../containers/ServicesList.jsx'

export default function Services() {
  return (
    <>
      <h1>Our Services</h1>
      <p className="lead">
        From first assessment to full deployment, TechSales Pro offers
        end-to-end technology sales and consulting services.
      </p>
      <ServicesList />
    </>
  )
}
