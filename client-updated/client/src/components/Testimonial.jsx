import { assets } from "../assets/assets"

const Testimonials = () => {
    const dummyTestimonialData = [
        {
            image: "https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=200",
            name: 'John Doe',
            title: 'Marketing Director, TechCorp',
            content: 'OrvynAI has revolutionized our content workflow. The quality of the articles is outstanding, and it saves us hours of work every week.',
            rating: 4,
        },
        {
            image: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200",
            name: 'Jane Smith',
            title: 'Content Creator, TechCorp',
            content: 'OrvynAI has made our content creation process effortless. The AI tools have helped us produce high-quality content faster than ever before.',
            rating: 5,
        },
        {
            image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200&h=200&auto=format&fit=crop",
            name: 'David Lee',
            title: 'Content Writer, TechCorp',
            content: 'OrvynAI has transformed our content creation process. The AI tools have helped us produce high-quality content faster than ever before.',
            rating: 4,
        },
    ]

    return (
        <div className='px-4 sm:px-20 xl:px-32 py-24 bg-[#FFFCF9]'>
            <div className='text-center'>
                <h2 className='text-[#25232A] text-[36px] sm:text-[42px] font-semibold'>Loved by Creators</h2>
                <p className='text-[#77727D] max-w-lg mx-auto text-sm sm:text-base mt-2'>Don't just take our word for it. Here's what our users are saying.</p>
            </div>
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12 justify-items-center'>
                {dummyTestimonialData.map((testimonial, index) => (
                    <div key={index} className='p-8 w-full max-w-sm rounded-2xl bg-white shadow-sm border border-[#E7DFD6] hover:border-[#6B2FA0]/40 hover:-translate-y-1 transition duration-300 flex flex-col justify-between'>
                        <div>
                            <div className="flex items-center gap-1">
                                {Array(5).fill(0).map((_, i) => (
                                    <img 
                                        key={i} 
                                        src={i < testimonial.rating ? assets.star_icon : assets.star_dull_icon} 
                                        className="w-4 h-4" 
                                        alt="star" 
                                    />
                                ))}
                            </div>
                            <p className='text-[#77727D] text-sm my-5 leading-relaxed'>"{testimonial.content}"</p>
                        </div>
                        <div>
                            <hr className='mb-5 border-[#E7DFD6]' />
                            <div className='flex items-center gap-4'>
                                <img src={testimonial.image} className='w-12 h-12 object-cover rounded-full border border-[#E7DFD6]' alt='' />
                                <div className='text-sm text-[#25232A]'>
                                    <h3 className='font-semibold'>{testimonial.name}</h3>
                                    <p className='text-xs text-[#77727D]'>{testimonial.title}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default Testimonials