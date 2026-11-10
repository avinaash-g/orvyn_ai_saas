import { PricingTable } from '@clerk/clerk-react'

const Plan = () => {
  return (
    <div className="max-w-4xl mx-auto z-20 my-24 px-6">
      <div className="text-center">
        <h2 className="text-[#25232A] text-[36px] sm:text-[42px] font-semibold">Choose Your Plan</h2>
        <p className="text-[#77727D] max-w-lg mx-auto text-sm sm:text-base mt-2">
            Start free and scale up as you grow. Find the perfect plan for your content creation needs.
        </p>
      </div>

      <div className='mt-12 bg-white rounded-2xl border border-[#E7DFD6] p-6 sm:p-8 shadow-sm'>
        <PricingTable />
      </div>
    </div>
  )
}

export default Plan