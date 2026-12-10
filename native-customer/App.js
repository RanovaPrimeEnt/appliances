import React, {useEffect,useState,useMemo,useRef} from 'react';
import {ActivityIndicator,FlatList,SafeAreaView,StatusBar,StyleSheet,Text,TextInput,TouchableOpacity,View,Image,ScrollView,BackHandler} from 'react-native';
import {isConfigured,supabase} from './src/supabase';

const price=p=>p.price==null?'Ask seller':(p.currency||'GHS')+' '+p.price;
function Photo({product,large=false}){
  const uri=product.primary_image_url;
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[uri]);
  return !failed&&typeof uri==='string'&&uri.startsWith('https://')?<Image source={{uri}} onError={()=>setFailed(true)} style={large?styles.large:styles.photo} resizeMode="contain"/>:<View style={[large?styles.large:styles.photo,styles.placeholder]}><Text>Product image unavailable</Text></View>;
}
export default function App(){
  const [products,setProducts]=useState([]),[stores,setStores]=useState([]),[selected,setSelected]=useState(null);
  const [state,setState]=useState('loading'),[message,setMessage]=useState(''),[query,setQuery]=useState('');
  const request=useRef(0);
  async function load(){
    const generation=++request.current;
    if(!isConfigured){setState('setup');return;}
    setState('loading');
    try{
      const [p,s]=await Promise.all([
        supabase.from('ranova_seller_products').select('id,store_id,name,category,short_description,description,price,currency,primary_image_url,stock_status,stock_quantity,moq,product_status').eq('product_status','active').order('created_at',{ascending:false}).limit(240),
        supabase.from('ranova_seller_stores').select('id,store_name,store_status').eq('store_status','active').order('updated_at',{ascending:false}).limit(60)
      ]);
      if(generation!==request.current)return;
      if(p.error||s.error)throw p.error||s.error;
      setProducts(p.data||[]);setStores(s.data||[]);setState('ready');
    }catch(e){if(generation===request.current){setMessage(e.message||'Unable to load marketplace');setState('error');}}
  }
  useEffect(()=>{load();return()=>{request.current++;};},[]);
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(selected){setSelected(null);return true;}return false;});return()=>sub.remove();},[selected]);
  const names=useMemo(()=>new Map(stores.map(s=>[String(s.id),s.store_name])),[stores]);
  const rows=useMemo(()=>products.filter(p=>[p.name,p.category,names.get(String(p.store_id))].some(v=>String(v||'').toLowerCase().includes(query.trim().toLowerCase()))),[products,names,query]);
  return <SafeAreaView style={styles.root}><StatusBar barStyle="dark-content"/>
    <View style={styles.header}><Text style={styles.brand}>RANOVA</Text><Text style={styles.sub}>Live Market</Text></View>
    {selected?<ScrollView contentContainerStyle={styles.list}>
      <TouchableOpacity accessibilityRole="button" onPress={()=>setSelected(null)} style={styles.button}><Text style={styles.buttonText}>Back to marketplace</Text></TouchableOpacity>
      <Photo product={selected} large/><Text style={styles.name}>{selected.name}</Text><Text style={styles.price}>{price(selected)}</Text>
      <Text>{names.get(String(selected.store_id))||'Marketplace seller'}</Text><Text>{selected.category||''}</Text>
      <Text style={styles.notice}>{selected.description||selected.short_description||'Contact seller for details.'}</Text>
      <Text>Availability: {selected.stock_status||'Check with seller'}</Text>
      <Text style={styles.notice}>Online purchasing is currently unavailable.</Text>
    </ScrollView>:<>
      <TextInput style={styles.search} value={query} onChangeText={setQuery} placeholder="Search products or stores" accessibilityLabel="Search marketplace"/>
      {state==='loading'&&<ActivityIndicator size="large" color="#176B61"/>}
      {state==='setup'&&<Text style={styles.notice}>Configure the existing marketplace Supabase URL and publishable key in .env.</Text>}
      {state==='error'&&<Text style={styles.notice}>Marketplace connection: {message}</Text>}
      <FlatList data={rows} keyExtractor={p=>String(p.id)} numColumns={2} contentContainerStyle={styles.list} refreshing={state==='loading'} onRefresh={load}
        ListEmptyComponent={state==='ready'?<Text>No matching products.</Text>:null}
        renderItem={({item})=><TouchableOpacity accessibilityRole="button" accessibilityLabel={'Open '+item.name} style={styles.product} onPress={()=>setSelected(item)}><Photo product={item}/><Text style={styles.name} numberOfLines={2}>{item.name}</Text><Text style={styles.price}>{price(item)}</Text><Text numberOfLines={1}>{names.get(String(item.store_id))||'Marketplace seller'}</Text></TouchableOpacity>}/>
      <TouchableOpacity accessibilityRole="button" onPress={load} style={styles.button}><Text style={styles.buttonText}>Refresh products</Text></TouchableOpacity>
    </>}
  </SafeAreaView>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:'#F8F7FC'},header:{padding:20,backgroundColor:'#fff'},brand:{fontSize:30,fontWeight:'800',color:'#176B61'},sub:{color:'#6E7E7A'},search:{margin:12,padding:12,backgroundColor:'#fff',borderRadius:10},list:{padding:10},product:{flex:1,margin:5,padding:10,backgroundColor:'#fff',borderRadius:12},photo:{width:'100%',height:130},large:{width:'100%',height:280,backgroundColor:'#fff'},placeholder:{alignItems:'center',justifyContent:'center'},name:{fontSize:17,fontWeight:'700',color:'#183330',marginVertical:6},price:{fontWeight:'700',color:'#176B61'},notice:{paddingVertical:14,color:'#243936'},button:{margin:12,padding:14,backgroundColor:'#176B61',borderRadius:10,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'700'}
});
