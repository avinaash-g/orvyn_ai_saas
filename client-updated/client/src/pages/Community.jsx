import { useState, useEffect, useCallback } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { Heart, Image as ImageIcon, Users } from "lucide-react";
import axios from 'axios';
import toast from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const Community = () => {
  const [creations, setCreations] = useState([]);
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const { getToken } = useAuth();

  // Only fetches and returns data; state is updated by the callers below.
  const loadCreations = useCallback(async () => {
    const token = await getToken({ skipCache: true });
    const { data } = await axios.get('/api/user/get-published-creations', {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!data.success) throw new Error(data.message);
    return data.creations || [];
  }, [getToken]);

  const imageLikeToggle = async (id) => {
    try {
      const token = await getToken({ skipCache: true });
      const { data } = await axios.post(
        '/api/user/toggle-like-creation',
        { id },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        toast.success(data.message);
        setCreations(await loadCreations());
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    const load = async () => {
      try {
        const list = await loadCreations();
        if (!ignore) setCreations(list);
      } catch (error) {
        if (!ignore) toast.error(error.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load();

    return () => {
      ignore = true;
    };
  }, [user, loadCreations]);

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon"><Users size={18} /></div>
          <div>
            <h1 className="page-title">Community Generations</h1>
            <p className="page-desc">
              Explore generative visuals and prompt art created across the VortexAI network.
            </p>
          </div>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-28">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : creations.length === 0 ? (
          <div className="panel">
            <div className="empty-state !py-20">
              <div className="empty-icon"><ImageIcon size={18} /></div>
              <h3 className="empty-title">No published creations yet</h3>
              <p className="empty-desc">Generate an image and check “Share to Community Showcase” to display it here.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {creations.map((creation) => {
              const hasLiked = creation.likes?.includes(user?.id);
              return (
                <div key={creation._id || creation.id} className="saas-card group flex flex-col overflow-hidden">
                  <div className="relative h-52 w-full overflow-hidden bg-surface-2">
                    <img
                      src={creation.content}
                      alt={creation.prompt || "VortexAI community render"}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-black/20 to-transparent p-3 opacity-0 transition duration-300 group-hover:opacity-100">
                      <p className="line-clamp-3 text-xs leading-relaxed text-white">“{creation.prompt}”</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-border-subtle px-3 py-2.5">
                    <span className="max-w-[150px] truncate text-xs text-muted">
                      {creation.prompt || 'Synthesized artwork'}
                    </span>

                    <button
                      onClick={() => imageLikeToggle(creation._id || creation.id)}
                      className="saas-button-secondary saas-button-sm font-mono"
                    >
                      <Heart size={13} className={hasLiked ? "fill-rose text-rose" : "text-muted"} />
                      <span>{creation.likes?.length || 0}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Community;