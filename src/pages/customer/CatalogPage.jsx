import { useMemo, useState } from 'react';
import { ChevronDown, Search, Sparkles } from 'lucide-react';
import CatalogProductCard from '../../components/common/CatalogProductCard';
import AiSizeAdvisorModal from '../../components/common/AiSizeAdvisorModal';
import { useOrders } from '../../context/OrderContext';

const CATEGORIES = ['Semua', 'Workshirt', 'Longsleeve'];

export default function CatalogPage() {
    const { products } = useOrders();
    const [searchInput, setSearchInput] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [category, setCategory] = useState('Semua');
    const [sortBy, setSortBy] = useState('default');
    const [isAiOpen, setIsAiOpen] = useState(false);

    const activeProducts = useMemo(() => {
        return products.filter((item) => item.publishStatus !== 'Arsip');
    }, [products]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        setAppliedSearch(searchInput);
    };

    const filteredProducts = useMemo(() => {
        const query = (appliedSearch || searchInput).trim().toLowerCase();

        let list = activeProducts.filter((product) => {
            const matchName = product.name.toLowerCase().includes(query);
            const matchCat = category === 'Semua' || product.category === category;
            return matchName && matchCat;
        });

        if (sortBy === 'price-asc') {
            list = [...list].sort((a, b) => a.price - b.price);
        } else if (sortBy === 'price-desc') {
            list = [...list].sort((a, b) => b.price - a.price);
        } else if (sortBy === 'available') {
            list = [...list].sort((a, b) => {
                const stockA = Object.values(a.variants || {}).reduce((x, y) => x + Number(y || 0), 0);
                const stockB = Object.values(b.variants || {}).reduce((x, y) => x + Number(y || 0), 0);
                return stockB - stockA;
            });
        }

        return list;
    }, [activeProducts, appliedSearch, searchInput, category, sortBy]);

    return (
        <div className="bg-white min-h-screen pt-[112px] sm:pt-[150px] pb-20 px-4 sm:px-6 overflow-x-clip">
            <div className="max-w-[1212px] mx-auto">
                <h1 className="text-3xl sm:text-[39px] font-bold text-black leading-[1.35]">
                    Katalog Produk
                </h1>

                <div className="mt-7 sm:mt-[38px] flex flex-col lg:flex-row items-stretch lg:items-center gap-3.5 sm:gap-4 lg:gap-[91px]">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="w-full min-w-0 flex-1 h-[52px] sm:h-[56px] rounded-full border-2 border-[#D3D1CE] flex items-center pl-4 sm:pl-5 pr-1.5 sm:pr-2 gap-1 overflow-hidden focus-within:border-[#141937] transition-colors"
                    >
                        <Search className="w-[16px] h-[16px] text-[#1E1E1E] shrink-0" strokeWidth={1.8} />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => {
                                setSearchInput(e.target.value);
                                if (e.target.value === '') setAppliedSearch('');
                            }}
                            placeholder="Cari Produk..."
                            className="flex-1 min-w-0 w-full bg-transparent px-2.5 sm:px-4 text-sm sm:text-[15.2px] text-[#090F15] placeholder:text-[#B3B3B3] focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="px-5 sm:px-0 sm:w-[106px] h-[38px] sm:h-[40px] rounded-full bg-[#141937] text-white text-sm sm:text-[15.2px] font-normal hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                        >
                            Cari
                        </button>
                    </form>

                    <div className="relative w-full lg:w-[392px] h-[52px] sm:h-[56px] shrink-0">
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            aria-label="Urutkan produk"
                            className={`w-full h-full appearance-none rounded-full border-2 border-[#D3D1CE] bg-white pl-5 sm:pl-6 pr-14 sm:pr-16 text-sm sm:text-[15.2px] focus:outline-none focus:border-[#141937] cursor-pointer ${sortBy === 'default' ? 'text-[#B3B3B3]' : 'text-[#090F15]'
                                }`}
                        >
                            <option value="default" className="text-[#090F15]">
                                Urutkan
                            </option>
                            <option value="price-asc" className="text-[#090F15]">
                                Harga: Rendah ke Tinggi
                            </option>
                            <option value="price-desc" className="text-[#090F15]">
                                Harga: Tinggi ke Rendah
                            </option>
                            <option value="available" className="text-[#090F15]">
                                Stok Terbanyak
                            </option>
                        </select>
                        <span className="pointer-events-none absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 w-[38px] h-[38px] sm:w-[40px] sm:h-[40px] rounded-full bg-black text-white flex items-center justify-center">
                            <ChevronDown className="w-5 h-5" strokeWidth={2.5} />
                        </span>
                    </div>
                </div>

                <div className="mt-9 sm:mt-[43px] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3 sm:gap-[20px]">
                        {CATEGORIES.map((cat) => {
                            const active = category === cat;
                            return (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setCategory(cat)}
                                    className={`font-poppins h-[34px] px-[18px] rounded-full text-[16px] sm:text-[19.5px] font-normal leading-none inline-flex items-center justify-center transition-colors cursor-pointer ${active
                                            ? 'bg-[#151B3B] text-white border border-[#151B3B]'
                                            : 'bg-white text-[#151B3B] border border-black hover:bg-[#151B3B]/5'
                                        }`}
                                >
                                    {cat}
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsAiOpen(true)}
                        className="font-poppins h-[34px] px-[18px] rounded-full bg-white text-[#151B3B] border border-black text-[16px] sm:text-[19.5px] font-normal leading-none inline-flex items-center gap-2 hover:bg-[#151B3B] hover:text-white transition-colors cursor-pointer"
                    >
                        <span>AI Size Advisor</span>
                        <Sparkles className="w-[17px] h-[17px]" strokeWidth={1.8} />
                    </button>
                </div>

                {filteredProducts.length > 0 ? (
                    <div className="mt-10 sm:mt-[43px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 xl:gap-[70px]">
                        {filteredProducts.map((product) => (
                            <CatalogProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="mt-12 rounded-[20px] border border-[#D3D1CE] p-12 text-center">
                        <p className="text-xl font-bold text-[#090F15]">Produk tidak ditemukan</p>
                        <p className="text-sm text-[#8C8E8D] mt-1">
                            Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearchInput('');
                                setAppliedSearch('');
                                setCategory('Semua');
                                setSortBy('default');
                            }}
                            className="mt-4 px-6 py-2 rounded-full bg-[#151B3B] text-white text-sm font-medium cursor-pointer"
                        >
                            Reset Pencarian
                        </button>
                    </div>
                )}

                <p className="mt-14 sm:mt-[56px] text-center text-base sm:text-[21.5px] font-normal text-[#141937]">
                    Menampilkan {filteredProducts.length} dari {activeProducts.length} produk
                </p>
            </div>

            <AiSizeAdvisorModal isOpen={isAiOpen} onClose={() => setIsAiOpen(false)} />
        </div>
    );
}